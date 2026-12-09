import type { Insight, InsightPoint, MarketKind, Peer } from '../shared/types'
import { cached } from './lib/cache'
import type { Company } from '../shared/types'
import { loadCompany, parseSecid } from './data'
import { loadUsPeers } from './usPeers'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

/** 同行最多拉多少家：用于算名次，前端只画前面一部分 */
const PEER_FETCH = 100
const PEER_LIMIT = 30

// f12 代码 f13 市场 f14 名称 f20 总市值 f115 市盈率TTM f9 动态市盈率 f23 市净率
// f37 ROE（累计） f40 营收 f41 营收同比 f129 净利率
const FIELDS = 'f12,f13,f14,f20,f115,f9,f23,f37,f40,f41,f129'

/** 这些板块是指数成分、资金、技术形态之类，不说明公司做什么 */
const GENERIC_TAG =
  /融资融券|沪股通|深股通|港股通|HS300|上证|深证|中证|创业板|科创|MSCI|富时|标准普尔|标普|机构重仓|基金|股东户数|券商金股|趋势股|热股|新高|新低|百元股|低价股|大盘|中盘|小盘|权重|风格|预盈|预增|破净|昨日|次新|AH股|板块$|_$|央视50|茅指数|宁组合|行业龙头|恒生|国企|蓝筹|红筹|高股息|中特估|ETF|专精特新|养老金|社保|QFII|信托重仓|保险重仓|转债标的|长期破净|高送转|彭博|道琼斯|纳斯达克|^中概股$|^美股|低市盈率|证金|汇金|红利|风险提示|增发|预案|指数$|回购|举牌|解禁|摘帽|^ST|股权转让|送转|业绩预|分拆|重组/

async function getJson(url: string, referer: string, retries = 1): Promise<unknown> {
  try {
    return await getJsonOnce(url, referer)
  } catch (error) {
    // push2 偶尔直接断开连接，重试一次通常就好
    if (retries <= 0) throw error
    await new Promise((resolve) => setTimeout(resolve, 300))
    return getJson(url, referer, retries - 1)
  }
}

async function getJsonOnce(url: string, referer: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Referer: referer, Accept: 'application/json,text/plain,*/*' },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`数据源返回 ${res.status}`)
  const text = (await res.text()).replace(/^﻿/, '').trim()
  return JSON.parse(text) as unknown
}

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function rows(value: unknown): Record<string, unknown>[] {
  const list = Array.isArray(value) ? value : record(value) ? Object.values(value as object) : []
  return list.map(record).filter((row): row is Record<string, unknown> => !!row)
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const t = value.replace(/\s+/g, ' ').trim()
  return t && t !== '-' && t !== '--' ? t : null
}

async function slist(
  secid: string,
  spt: number,
  pz: number,
  fields: string,
): Promise<{ total: number | null; list: Record<string, unknown>[] }> {
  const url =
    `https://push2.eastmoney.com/api/qt/slist/get?spt=${spt}&secid=${encodeURIComponent(secid)}` +
    `&fields=${fields}&pi=0&pz=${pz}&po=1&fid=f20&fltt=2&invt=2`
  const data = record(record(await getJson(url, 'https://quote.eastmoney.com/'))?.data)
  return { total: num(data?.total), list: rows(data?.diff) }
}

/** 自己那一行用公司页已经拿到的数据，口径与评分一致，也少一次请求。 */
function selfPeer(company: Company): Peer {
  const a = company.kind === 'A'
  return {
    secid: company.secid,
    code: company.code,
    name: company.name,
    nameEn: company.englishName ?? undefined,
    self: true,
    marketCap: company.marketCap,
    pe: company.pe,
    pb: company.pb,
    revenue: a ? company.revenue : null,
    revenueGrowth: a ? company.revenueGrowth : null,
    netMargin: a ? company.netMargin : null,
    roe: a ? company.roe : null,
  }
}

/** 报告期累计月数：A 股同一季报季里同行口径一致，用当前季度推算 */
function reportMonths(now = new Date()): number {
  // 一季报 4 月底、中报 8 月底、三季报 10 月底、年报次年 4 月底前披露
  const m = now.getMonth() + 1
  if (m >= 11) return 9
  if (m >= 9) return 6
  if (m >= 5) return 3
  return 9 // 1–4 月：年报未出齐，多数仍是三季报
}

function toPeer(row: Record<string, unknown>, kind: MarketKind, self: boolean, months: number): Peer | null {
  const code = text(row.f12)
  const market = num(row.f13)
  // 只去掉汉字之间的填充空格（“五 粮 液”），保留英文名里的空格
  const name = text(row.f14)?.replace(/(?<=[\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '')
  if (!code || market == null || !name) return null
  const id = parseSecid(`${market}.${code}`)
  if (!id) return null
  const a = kind === 'A'
  // HK/US 的这些字段数据源填 0 表示没有
  const real = (value: unknown) => {
    const n = num(value)
    return n == null || (!a && n === 0) ? null : n
  }
  const pct = (value: unknown) => {
    const n = real(value)
    return n == null ? null : n / 100
  }
  const roe = a ? pct(row.f37) : null
  return {
    secid: id.secid,
    code: id.code,
    name,
    self,
    marketCap: real(row.f20),
    pe: real(row.f115) ?? real(row.f9),
    pb: real(row.f23),
    revenue: a ? real(row.f40) : null,
    revenueGrowth: a ? pct(row.f41) : null,
    netMargin: a ? (real(row.f129) ? (real(row.f129) as number) / 100 : null) : null,
    roe: roe == null ? null : (roe * 12) / months,
  }
}

function isDuplicateLine(peer: Peer): boolean {
  // 港股人民币柜台、权证，A 股的 B 股，都是同一家公司的另一条交易线
  return /-R$|-WR$|-RW$/.test(peer.name) || /^(0\.200|1\.900)/.test(peer.secid)
}

type Core = {
  headline: string | null
  summary: string | null
  industryNote: InsightPoint | null
  strengths: InsightPoint[]
}

async function loadCore(prefix: string): Promise<Core> {
  const json = record(
    await getJson(
      `https://emweb.securities.eastmoney.com/PC_HSF10/CoreConception/PageAjax?code=${prefix}`,
      'https://emweb.securities.eastmoney.com/',
    ),
  )
  const points = rows(json?.hxtc)
  const of = (kind: string) => points.filter((row) => text(row.KEY_CLASSIF) === kind)
  const main = of('主营业务')[0]
  const industry = of('行业背景')[0] ?? of('行业地位')[0]
  const strengths = [...of('核心竞争力'), ...of('竞争优势')]
    .map((row) => ({ title: text(row.KEYWORD) ?? '', text: text(row.MAINPOINT_CONTENT) ?? '' }))
    .filter((point) => point.title && point.text)
    .slice(0, 6)
  return {
    headline: main ? text(main.KEYWORD) : null,
    summary: main ? text(main.MAINPOINT_CONTENT) : null,
    industryNote:
      industry && text(industry.MAINPOINT_CONTENT)
        ? { title: text(industry.KEYWORD) ?? '行业背景', text: text(industry.MAINPOINT_CONTENT) as string }
        : null,
    strengths,
  }
}

async function settle<T>(label: string, task: Promise<T>): Promise<T | null> {
  try {
    return await task
  } catch (error) {
    console.error(`[insight:${label}]`, error instanceof Error ? error.message : error)
    return null
  }
}

export async function loadInsight(secid: string): Promise<Insight> {
  const id = parseSecid(secid)
  if (!id) throw new Error('代码格式不正确')
  return cached(`insight:${id.secid}`, 10 * 60_000, async () => {
    const [core, board, concepts, peers, self] = await Promise.all([
      id.kind === 'A' ? settle('core', loadCore(id.f10)) : Promise.resolve(null),
      settle('board', slist(id.secid, 1, 3, 'f12,f13,f14')),
      settle('concepts', slist(id.secid, 3, 60, 'f12,f14')),
      settle('peers', slist(id.secid, 2, PEER_FETCH, FIELDS)),
      settle('self', loadCompany(id.secid)),
    ])

    const boardRow = board?.list.find(
      (row) => text(row.f12) !== id.code && num(row.f13) !== null && num(row.f13)! >= 90,
    )
    const boardInfo = boardRow
      ? {
          code: text(boardRow.f12) ?? '',
          name: text(boardRow.f14) ?? '',
          // 美股只有“信息技术”这类大类板块，不是严格意义上的同行
          broad: id.kind === 'US',
        }
      : null

    const months = reportMonths()
    const me = self ? selfPeer(self) : null
    const others = (peers?.list ?? [])
      .map((row) => toPeer(row, id.kind, false, months))
      .filter((peer): peer is Peer => !!peer && peer.secid !== id.secid && !isDuplicateLine(peer))
    const all = [...others, ...(me ? [me] : [])].sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1))

    let rank: number | null = null
    if (me?.marketCap != null) {
      const fetchedAll = peers?.total == null || others.length + 1 >= (peers.total ?? 0)
      const smallest = others.length ? Math.min(...others.map((peer) => peer.marketCap ?? Infinity)) : Infinity
      // 自己比拉到的最小一家还小、且板块没拉全时，名次算不准
      if (fetchedAll || me.marketCap >= smallest) rank = all.findIndex((peer) => peer.self) + 1
    }
    let list = all.slice(0, PEER_LIMIT)
    if (me && !list.some((peer) => peer.self)) list = [...list.slice(0, PEER_LIMIT - 1), me]

    // 美股：东方财富只有大类板块，改用 Nasdaq 细分行业；失败时退回大类板块
    const us = id.kind === 'US' && me ? await settle('us-peers', loadUsPeers(id.code, me, PEER_LIMIT)) : null
    if (us) {
      return {
        ...base(),
        board: { code: `nasdaq:${us.industry}`, name: us.label, broad: false, source: 'Nasdaq 行业分类' },
        peers: us.peers,
        peerTotal: us.total,
        rank: us.rank,
      }
    }

    return {
      ...base(),
      board: boardInfo ? { ...boardInfo, source: '东方财富行业板块' } : null,
      peers: list,
      peerTotal: peers?.total == null ? null : peers.total + 1,
      rank,
    }

    function base() {
      const boardName = boardInfo?.name ?? ''
      const a = id!.kind === 'A'
      return {
        headline: core?.headline ?? null,
        summary: core?.summary ?? null,
        industryNote: core?.industryNote ?? null,
        strengths: core?.strengths ?? [],
        tags: (concepts?.list ?? [])
          .map((row) => text(row.f14)?.trim() ?? '')
          .filter((name) => name && name !== boardName && !GENERIC_TAG.test(name) && !/Ⅰ|Ⅱ|Ⅲ/.test(name))
          .slice(0, 10),
        fields: { growth: a, margin: a, roe: a, revenue: a },
      }
    }
  })
}
