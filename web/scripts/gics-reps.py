#!/usr/bin/env python3
"""
生成 GICS 子行业的代表公司：src/lib/gicsReps.ts

数据来源：
  1. GICS 子行业归属：维基百科 S&P 500 / 400 / 600 成分股列表（约 1500 家，含 GICS Sub-Industry）
  2. 市值：Nasdaq 选股器（api.nasdaq.com），每个子行业按市值取前 N 家
  3. secid 与中文名：本地后端 /api/search（东方财富），站内公司页用的就是它

另有少量不在 S&P 1500 里的知名公司（外国 ADR、新上市等），见 EXTRAS，归类为人工判断、未经核实。

用法（需要先启动后端 go run ./cmd/server）：
  cd web && python3 scripts/gics-reps.py
只用标准库。网络请求走环境变量里的代理（如 HTTPS_PROXY）。
"""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

PER_SUB = 5
API = 'http://127.0.0.1:8080'
OUT = Path(__file__).resolve().parent.parent / 'src' / 'lib' / 'gicsReps.ts'
UA = 'Mozilla/5.0 (InvestHub gics-reps script)'

# 不在 S&P 1500、但值得列出的公司：代码 → 子行业（人工判断，未经核实）
EXTRAS = {
    'TSM': '45301020', 'ARM': '45301020', 'ASML': '45301010',
    'NVO': '35202010', 'TEM': '35103010',
    'SPOT': '50202010', 'RBLX': '50202020',
    'MELI': '25503030', 'RIVN': '25102010',
    'CCJ': '10102050', 'UEC': '10102050', 'ET': '10102040',
    'SCCO': '15104025', 'AEM': '15104030',
    'RKLB': '20101010', 'SYM': '20106020',
    'NET': '45102030', 'CRWV': '45102030', 'NBIS': '45102030',
    'BEP': '55105020',
    'BUD': '30201010', 'TAP': '30201010',
}


def get(url: str, accept: str = '*/*') -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                return resp.read()
        except Exception as err:  # noqa: BLE001
            if attempt == 2:
                raise
            print(f'  重试 {url}: {err}', file=sys.stderr)
            time.sleep(2)
    raise RuntimeError('unreachable')


class Tables(HTMLParser):
    """维基百科页面里的顶层表格 → 行列文字"""

    def __init__(self):
        super().__init__()
        self.tables, self.table, self.row, self.cell, self.depth = [], None, None, None, 0

    def handle_starttag(self, tag, attrs):
        if tag == 'table':
            self.depth += 1
            if self.depth == 1:
                self.table = []
        elif self.depth == 1 and tag == 'tr':
            self.row = []
        elif self.depth == 1 and tag in ('td', 'th'):
            self.cell = ''

    def handle_endtag(self, tag):
        if tag == 'table':
            if self.depth == 1:
                self.tables.append(self.table)
            self.depth -= 1
        elif self.depth == 1 and tag in ('td', 'th') and self.row is not None and self.cell is not None:
            self.row.append(re.sub(r'\s+', ' ', self.cell).strip())
            self.cell = None
        elif self.depth == 1 and tag == 'tr' and self.row is not None:
            self.table.append(self.row)
            self.row = None

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data


def sp1500() -> list[dict]:
    out = []
    for n in (500, 400, 600):
        parser = Tables()
        parser.feed(get(f'https://en.wikipedia.org/wiki/List_of_S%26P_{n}_companies').decode('utf-8'))
        for table in parser.tables:
            head = [h.lower() for h in (table[0] if table else [])]
            if not any('sub-industry' in h for h in head) or 'symbol' not in head:
                continue
            si, gi = head.index('symbol'), next(i for i, h in enumerate(head) if 'sub-industry' in h)
            ni = next(i for i, h in enumerate(head) if h in ('security', 'company'))
            for row in table[1:]:
                if len(row) > gi:
                    out.append({'sym': row[si], 'name': row[ni], 'sub': re.sub(r'\[\d+\]', '', row[gi]).strip()})
            break
        print(f'S&P {n}: 累计 {len(out)} 家', file=sys.stderr)
    return out


def market_caps() -> dict[str, float]:
    caps = {}
    for exchange in ('nasdaq', 'nyse', 'amex'):
        url = f'https://api.nasdaq.com/api/screener/stocks?tableonly=true&download=true&exchange={exchange}'
        for row in json.loads(get(url, 'application/json'))['data']['rows']:
            try:
                caps[row['symbol'].strip()] = float(row['marketCap'] or 0)
            except ValueError:
                pass
    return caps


def lookup(sym: str) -> dict | None:
    """后端搜索：代码完全一致的美股 → secid、中文名、英文名。BRK.B 这类在东方财富写作 BRK_B"""
    for q in dict.fromkeys([sym, sym.replace('.', '_'), sym.replace('.', '-')]):
        try:
            hits = json.loads(get(f'{API}/api/search?q={urllib.parse.quote(q)}', 'application/json'))['hits']
        except Exception:  # noqa: BLE001
            continue
        for hit in hits:
            if hit.get('kind') == 'US' and hit['code'].upper() in (q.upper(), sym.upper()):
                return hit
    return None


def main():
    structure = Path(__file__).resolve().parent.parent / 'src' / 'lib' / 'gics.ts'
    name2code = {en: code for code, en in re.findall(r"\['(\d{8})', '[^']*', '([^']*)'\]", structure.read_text())}
    if len(name2code) != 163:
        sys.exit(f'从 gics.ts 读到 {len(name2code)} 个子行业，应为 163')

    members = sp1500()
    caps = market_caps()
    print(f'市值数据 {len(caps)} 家', file=sys.stderr)

    by_sub: dict[str, list[tuple[float, str, str, bool]]] = {}
    unknown = set()
    seen = set()  # 维基的 400/600 名单偶有重复（如 PAYC），同一代码只收一次
    for m in members:
        if m['sym'] in seen:
            continue
        seen.add(m['sym'])
        code = name2code.get(m['sub'])
        if not code:
            unknown.add(m['sub'])
            continue
        cap = caps.get(m['sym'].replace('.', '/'), caps.get(m['sym']))
        if cap:  # 选股器里没有的视为已退市或停牌，跳过
            by_sub.setdefault(code, []).append((cap, m['sym'], m['name'], True))
    if unknown:
        print('对不上的子行业名：', unknown, file=sys.stderr)
    in_index = {m['sym'] for m in members}
    for sym, code in EXTRAS.items():
        if sym not in in_index and caps.get(sym):
            by_sub.setdefault(code, []).append((caps[sym], sym, sym, False))

    picked = {code: sorted(rows, reverse=True)[:PER_SUB] for code, rows in by_sub.items()}
    syms = sorted({row[1] for rows in picked.values() for row in rows})
    print(f'查询 {len(syms)} 家公司的 secid…', file=sys.stderr)
    with ThreadPoolExecutor(6) as pool:
        found = dict(zip(syms, pool.map(lookup, syms)))

    reps: dict[str, list[str]] = {}
    names: dict[str, tuple[str, str]] = {}
    unverified: list[str] = []
    missing: list[str] = []
    for code in sorted(picked):
        for cap, sym, wiki_name, verified in picked[code]:
            hit = found.get(sym)
            if not hit:
                missing.append(sym)
                continue
            secid = hit['secid']
            reps.setdefault(code, []).append(secid)
            en = wiki_name if verified else (hit.get('nameEn') or sym)
            names[secid] = (hit['name'] or en, en)
            if not verified:
                unverified.append(sym)

    lines = [
        '// 由 scripts/gics-reps.py 生成，不要手改。重新生成：cd web && python3 scripts/gics-reps.py',
        f'// 子行业归属来自维基百科 S&P 1500 成分股列表；每个子行业按市值取前 {PER_SUB} 家；secid 与中文名来自东方财富。',
        f'// 以下公司不在 S&P 1500，归类为人工判断、未经核实：{", ".join(sorted(unverified)) or "无"}',
        "import type { Text } from './stocks'",
        '',
        'export const GICS_REPS: Record<string, string[]> = {',
    ]
    for code in sorted(reps):
        lines.append(f"  '{code}': [{', '.join(repr(s) for s in reps[code])}],")
    lines += ['}', '', 'export const GICS_REP_NAMES: Record<string, Text> = {']
    for secid in sorted(names):
        zh, en = names[secid]
        lines.append(f'  {json.dumps(secid)}: {{ zh: {json.dumps(zh, ensure_ascii=False)}, en: {json.dumps(en, ensure_ascii=False)} }},')
    lines.append('}')
    OUT.write_text('\n'.join(lines) + '\n')

    empty = sorted(set(name2code.values()) - set(reps))
    print(f'写入 {OUT}：{len(reps)}/163 个子行业有代表公司，共 {len(names)} 家', file=sys.stderr)
    print(f'仍为空的子行业：{empty}', file=sys.stderr)
    if missing:
        print(f'东方财富查不到、已跳过：{missing}', file=sys.stderr)


if __name__ == '__main__':
    main()
