/**
 * 美股期权链：数据来自 Nasdaq 公开接口（延迟约 15 分钟）。
 * 接口只给报价、成交量和持仓量；隐含波动率与希腊字母在这里用 Black-Scholes 推算。
 */
import type { OptionChain, OptionExpiry, OptionQuote, OptionRow } from '../shared/types'
import { greeks, impliedVol, type Side } from './lib/blackScholes'
import { cached } from './lib/cache'

/** 推算用的无风险利率（近似美国短期国债收益率） */
const RATE = 0.04
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const SYMBOL_RE = /^[A-Z][A-Z0-9.]{0,9}$/
const MONTH_RE = /^\d{4}-\d{2}-\d{2}\|\d{4}-\d{2}-\d{2}$/

export function normalizeSymbol(raw: string | null): string | null {
  const symbol = (raw ?? '').trim().toUpperCase()
  return SYMBOL_RE.test(symbol) ? symbol : null
}

export function normalizeMonth(raw: string | null): string | null {
  return raw && MONTH_RE.test(raw) ? raw : null
}

type NasdaqRow = Record<string, string | null | boolean>
type NasdaqData = {
  lastTrade: string | null
  table: { rows: NasdaqRow[] | null }
  filterlist?: { fromdate?: { filter: { label: string; value: string }[] } }
}

async function fetchNasdaq(symbol: string, assetclass: string, month: string | null): Promise<NasdaqData | null> {
  const params = new URLSearchParams({ assetclass, limit: '2000', money: 'all' })
  if (month) {
    const [from, to] = month.split('|')
    params.set('fromdate', from)
    params.set('todate', to)
  }
  const url = `https://api.nasdaq.com/api/quote/${encodeURIComponent(symbol)}/option-chain?${params}`
  const res = await fetch(url, {
    // 注意：带上 Origin/Referer 时这个接口会返回空表
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new Error(`期权数据源返回 ${res.status}`)
  const body = (await res.json()) as { data: NasdaqData | null }
  const data = body.data
  return data?.table?.rows?.length ? data : null
}

/** 个股用 stocks，ETF（SPY、QQQ）要用 etf；记住每个代码试出来的类别 */
const assetClassOf = new Map<string, string>()

async function loadRaw(symbol: string, month: string | null): Promise<NasdaqData> {
  const known = assetClassOf.get(symbol)
  for (const assetclass of known ? [known] : ['stocks', 'etf']) {
    const data = await fetchNasdaq(symbol, assetclass, month)
    if (data) {
      assetClassOf.set(symbol, assetclass)
      return data
    }
  }
  throw new Error(`${symbol} 没有可用的期权数据`)
}

function num(raw: unknown): number | null {
  if (typeof raw !== 'string') return null
  const value = Number(raw.replace(/,/g, ''))
  return raw.trim() === '' || raw.includes('--') || !Number.isFinite(value) ? null : value
}

const MONTHS: Record<string, string> = {
  January: '01', February: '02', March: '03', April: '04', May: '05', June: '06',
  July: '07', August: '08', September: '09', October: '10', November: '11', December: '12',
}

/** "December 18, 2026" → "2026-12-18" */
function groupDate(label: string): string | null {
  const m = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(label.trim())
  if (!m || !MONTHS[m[1]]) return null
  return `${m[3]}-${MONTHS[m[1]]}-${m[2].padStart(2, '0')}`
}

/** 美股期权在美东 16:00 收盘到期；按 UTC 21:00 近似（夏令时差一小时，对结果影响很小） */
function yearsTo(date: string, now: number): number {
  const expiry = Date.parse(`${date}T21:00:00Z`)
  return Math.max(expiry - now, 3600_000) / (365 * 86400_000)
}

function mid(row: NasdaqRow, prefix: 'c' | 'p'): number | null {
  const bid = num(row[`${prefix}_Bid`])
  const ask = num(row[`${prefix}_Ask`])
  return bid != null && ask != null && ask >= bid && ask > 0 ? (bid + ask) / 2 : null
}

/**
 * 用平值附近的认购-认沽平价反推标的价：S ≈ C − P + K·e^(−rT)。
 * 标的最新价和期权报价时间常对不齐，直接用会让同一行权价的认购、认沽 IV 差出好几个点；
 * 平价反推还顺带吸收了分红的影响。偏离最新价超过 3% 视为数据异常，退回最新价。
 */
function parityPrice(rows: NasdaqRow[], last: number, T: number): number {
  let best: { gap: number; implied: number } | null = null
  for (const row of rows) {
    const K = num(row.strike)
    const c = mid(row, 'c')
    const p = mid(row, 'p')
    if (K == null || c == null || p == null) continue
    const gap = Math.abs(K - last)
    if (!best || gap < best.gap) best = { gap, implied: c - p + K * Math.exp(-RATE * T) }
  }
  if (!best || Math.abs(best.implied / last - 1) > 0.03) return last
  return best.implied
}

function quote(row: NasdaqRow, prefix: 'c' | 'p', side: Side, S: number | null, K: number, T: number): OptionQuote {
  const bid = num(row[`${prefix}_Bid`])
  const ask = num(row[`${prefix}_Ask`])
  const last = num(row[`${prefix}_Last`])
  const base: OptionQuote = {
    last,
    change: num(row[`${prefix}_Change`]),
    bid,
    ask,
    volume: num(row[`${prefix}_Volume`]),
    openInterest: num(row[`${prefix}_Openinterest`]),
    iv: null,
    delta: null,
    gamma: null,
    theta: null,
    vega: null,
  }
  // 有双边报价用中间价，否则退回最新成交价（可能偏旧）
  const mark = mid(row, prefix) ?? last
  if (S == null || mark == null || mark <= 0) return base
  const input = { side, S, K, T, r: RATE }
  const sigma = impliedVol(mark, input)
  if (sigma == null) return base
  return { ...base, iv: sigma, ...greeks({ ...input, sigma }) }
}

function build(symbol: string, data: NasdaqData, month: string | null): OptionChain {
  const underlying = num(/\$([\d,.]+)/.exec(data.lastTrade ?? '')?.[1] ?? null)
  const asOf = /AS OF (.+?)\)/i.exec(data.lastTrade ?? '')?.[1] ?? null
  const months = (data.filterlist?.fromdate?.filter ?? []).filter((item) => MONTH_RE.test(item.value))
  const now = Date.now()

  // 先按到期日分组：数据源用一行 expirygroup 作为每组的表头
  const groups: { date: string; rows: NasdaqRow[] }[] = []
  for (const row of data.table.rows ?? []) {
    const date = typeof row.expirygroup === 'string' && row.expirygroup ? groupDate(row.expirygroup) : null
    if (date) groups.push({ date, rows: [] })
    else if (groups.length && num(row.strike) != null) groups[groups.length - 1].rows.push(row)
  }

  const expiries: OptionExpiry[] = groups.map(({ date, rows }) => {
    const T = yearsTo(date, now)
    const S = underlying == null ? null : parityPrice(rows, underlying, T)
    const items: OptionRow[] = rows.map((row) => {
      const strike = num(row.strike) as number
      return {
        strike,
        call: quote(row, 'c', 'call', S, strike, T),
        put: quote(row, 'p', 'put', S, strike, T),
      }
    })
    items.sort((a, b) => a.strike - b.strike)
    return { date, days: Math.max(0, Math.ceil((Date.parse(`${date}T21:00:00Z`) - now) / 86400_000)), rows: items }
  })

  return {
    symbol,
    underlying,
    asOf,
    months,
    month: month ?? months[0]?.value ?? '',
    expiries: expiries.filter((expiry) => expiry.rows.length),
    rate: RATE,
  }
}

export function loadOptionChain(symbol: string, month: string | null): Promise<OptionChain> {
  // 数据源一次要 1–8 秒，缓存 30 秒（前端盘中每 60 秒刷新一次）；并发同请求合并
  return cached(`options:${symbol}:${month ?? ''}`, 30_000, async () => build(symbol, await loadRaw(symbol, month), month))
}
