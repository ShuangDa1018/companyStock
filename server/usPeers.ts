import type { Peer } from '../shared/types'
import { cached } from './lib/cache'
import { loadUsQuotes } from './data'

/**
 * 美股同行：用 Nasdaq 股票筛选器里的细分行业（如 Semiconductors、Auto Manufacturing）。
 * 东方财富的美股板块只有“信息技术”这种大类，英特尔会和苹果、Meta 排在一起，不能当同行看。
 */

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

export type Listing = {
  symbol: string
  name: string
  industry: string
  marketCap: number | null
  market: '105' | '106' | '107'
}

/** 不是普通股的交易线：权证、优先股、单位、配股权、债券 */
const NOT_COMMON = /warrant|preferred|\bunits?\b|\brights?\b|notes due|debenture|depositary shares representing/i

/** 常见行业的中文名；没收录的显示英文原名 */
const INDUSTRY_ZH: Record<string, string> = {
  Semiconductors: '半导体',
  'Computer Manufacturing': '计算机硬件',
  'Auto Manufacturing': '汽车制造',
  'Major Banks': '大型银行',
  'Beverages (Production/Distribution)': '饮料',
  'Computer Software: Prepackaged Software': '软件',
  'Computer Software: Programming Data Processing': '软件与数据服务',
  'EDP Services': '信息技术服务',
  'Business Services': '商业服务',
  'Catalog/Specialty Distribution': '电商与零售',
  'Internet and Information Services': '互联网信息服务',
  'Biotechnology: Pharmaceutical Preparations': '制药',
  'Pharmaceuticals and Biotechnology': '医药生物',
  'Medical/Dental Instruments': '医疗器械',
  'Oil & Gas Production': '油气开采',
  'Integrated oil Companies': '综合石油',
  'Electric Utilities: Central': '电力',
  Aerospace: '航空航天',
  'Telecommunications Equipment': '通信设备',
  'Radio And Television Broadcasting And Communications Equipment': '通信设备',
  'Investment Bankers/Brokers/Service': '投资银行与券商',
  'Property-Casualty Insurers': '财产保险',
  'Life Insurance': '人寿保险',
  Restaurants: '餐饮',
  'Department/Specialty Retail Stores': '零售',
  'Industrial Machinery/Components': '工业机械',
  'Electronic Components': '电子元件',
  'Real Estate Investment Trusts': '房地产信托',
  'Packaged Foods': '包装食品',
  'Movies/Entertainment': '影视娱乐',
}

function num(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value.replace(/[$,]/g, '')) : typeof value === 'number' ? value : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

/** 按交易所分别拉，才知道每只股票的东方财富市场号（纳斯达克 105、纽交所 106、美交所 107） */
const EXCHANGES = [
  { exchange: 'nasdaq', market: '105' },
  { exchange: 'nyse', market: '106' },
  { exchange: 'amex', market: '107' },
] as const

async function loadExchange(exchange: string, market: Listing['market']): Promise<Listing[]> {
  const res = await fetch(
    `https://api.nasdaq.com/api/screener/stocks?tableonly=true&download=true&exchange=${exchange}`,
    {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(40000),
    },
  )
  if (!res.ok) throw new Error(`Nasdaq 返回 ${res.status}`)
  const json = (await res.json()) as {
    data?: { rows?: Record<string, unknown>[] }
  }
  const rows = json.data?.rows ?? []
  return rows.flatMap((row): Listing[] => {
    const symbol = typeof row.symbol === 'string' ? row.symbol.trim() : ''
    const name = typeof row.name === 'string' ? row.name.trim() : ''
    const industry = typeof row.industry === 'string' ? row.industry.trim() : ''
    if (!symbol || !name || !industry || /[.^/]/.test(symbol) || NOT_COMMON.test(name)) return []
    return [{ symbol, name, industry, marketCap: num(row.marketCap), market }]
  })
}

export async function loadListings(): Promise<Listing[]> {
  return cached('nasdaq:listings', 12 * 3600_000, async () => {
    const lists = await Promise.all(EXCHANGES.map((item) => loadExchange(item.exchange, item.market)))
    const list = lists.flat()
    if (list.length < 3000) throw new Error('Nasdaq 列表不完整')
    return list
  })
}

/** “Apple Inc. Common Stock”“Alphabet Inc. Class A Common Stock” → 公司英文名 */
export function cleanListingName(name: string): string {
  return name
    .replace(
      /\s+(class [a-z]\b.*|common stock.*|capital stock.*|ordinary shares.*|american depositary shares.*|sponsored adr.*|common shares.*|subordinate voting shares.*)$/i,
      '',
    )
    .trim()
}

/** 美股代码 → 英文名（搜索结果、首页在英文模式下用） */
export async function usEnglishNames(): Promise<Map<string, string>> {
  return cached('nasdaq:names', 12 * 3600_000, async () => {
    const map = new Map<string, string>()
    for (const item of await loadListings()) map.set(item.symbol, cleanListingName(item.name))
    return map
  })
}

/** 同一家公司的多类股（GOOG / GOOGL）只留市值最大的一条 */
export function companyKey(name: string): string {
  return name
    .replace(
      /\b(class [a-z]\b.*|common stock.*|capital stock.*|ordinary shares.*|american depositary shares.*|sponsored adr.*)$/i,
      '',
    )
    .replace(/[.,]/g, '')
    .trim()
    .toLowerCase()
}

export type UsPeerResult = {
  industry: string
  label: string
  total: number
  rank: number | null
  peers: Peer[]
}

export async function loadUsPeers(code: string, self: Peer, limit: number): Promise<UsPeerResult | null> {
  const listings = await loadListings()
  const symbol = code.toUpperCase().replace(/_/g, '/')
  const me = listings.find((item) => item.symbol === symbol)
  if (!me) return null
  const seen = new Set<string>()
  const same = listings
    .filter((item) => item.industry === me.industry)
    .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
    .filter((item) => {
      const key = companyKey(item.name)
      if (seen.has(key)) return item.symbol === symbol
      seen.add(key)
      return true
    })
  const total = same.length
  const rankIndex = same.findIndex((item) => item.symbol === symbol)
  const top = same.filter((item) => item.symbol !== symbol).slice(0, limit - 1)
  const quotes = await loadUsQuotes(top.map((item) => item.symbol)).catch(() => new Map())
  const peers: Peer[] = top.map((item) => {
    const quote = quotes.get(item.symbol)
    return {
      secid: `${item.market}.${item.symbol}`,
      code: item.symbol,
      nameEn: cleanListingName(item.name),
      name: quote?.name || item.name.replace(/\s+(Inc|Corporation|Corp|Ltd|plc|Holdings?|Company|Co)\b.*$/i, ''),
      self: false,
      marketCap: quote?.marketCap ?? item.marketCap,
      pe: quote?.pe ?? null,
      pb: quote?.pb ?? null,
      revenue: null,
      revenueGrowth: null,
      netMargin: null,
      roe: null,
    }
  })
  const all = [...peers, self].sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1))
  return {
    industry: me.industry,
    label: INDUSTRY_ZH[me.industry] ?? me.industry,
    total,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    peers: all,
  }
}
