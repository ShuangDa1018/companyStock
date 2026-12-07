import iconv from 'iconv-lite'
import type {
  Bar,
  BusinessMix,
  Company,
  Forecast,
  MarketKind,
  QuoteLite,
  SearchHit,
  Segment,
  SegmentGroup,
  YearPoint,
} from '../shared/types'
import { cached } from './lib/cache'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

type Identity = {
  secid: string
  kind: MarketKind
  code: string
  symbol: string
  exchange: string
  f10: string
  secucode: string
  board: 'SH' | 'SZ' | 'BJ' | 'HK' | 'US'
}

export function parseSecid(secid: string): Identity | null {
  const m = /^(\d+)\.([A-Za-z0-9._-]{1,16})$/.exec(secid.trim())
  if (!m) return null
  const market = m[1]
  const raw = m[2]
  if (market === '1') {
    return {
      secid: `1.${raw}`,
      kind: 'A',
      code: raw,
      symbol: `sh${raw}`,
      exchange: '上交所',
      f10: `SH${raw}`,
      secucode: `${raw}.SH`,
      board: 'SH',
    }
  }
  if (market === '0') {
    const bj = /^(8|4|92)/.test(raw)
    return {
      secid: `0.${raw}`,
      kind: 'A',
      code: raw,
      symbol: bj ? `bj${raw}` : `sz${raw}`,
      exchange: bj ? '北交所' : '深交所',
      f10: `${bj ? 'BJ' : 'SZ'}${raw}`,
      secucode: `${raw}.${bj ? 'BJ' : 'SZ'}`,
      board: bj ? 'BJ' : 'SZ',
    }
  }
  if (market === '116') {
    const code = raw.padStart(5, '0')
    return {
      secid: `116.${code}`,
      kind: 'HK',
      code,
      symbol: `hk${code}`,
      exchange: '港交所',
      f10: code,
      secucode: `${code}.HK`,
      board: 'HK',
    }
  }
  const usSuffix = market === '105' ? 'O' : market === '106' ? 'N' : market === '107' ? 'A' : null
  if (!usSuffix) return null
  const exchange = market === '105' ? '纳斯达克' : market === '106' ? '纽交所' : '美交所'
  return {
    secid: `${market}.${raw.toUpperCase()}`,
    kind: 'US',
    code: raw.toUpperCase(),
    symbol: `us${raw.toUpperCase()}`,
    exchange,
    f10: `${raw.toUpperCase()}.${usSuffix}`,
    secucode: `${raw.toUpperCase()}.${usSuffix}`,
    board: 'US',
  }
}

async function getJson(url: string, referer: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Referer: referer, Accept: 'application/json,text/plain,*/*' },
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error(`数据源返回 ${res.status}`)
  const text = (await res.text()).replace(/^\uFEFF/, '').trim()
  return parseLoose(text)
}

function parseLoose(text: string): unknown {
  if (text.startsWith('{') || text.startsWith('[')) return JSON.parse(text) as unknown
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1)) as unknown
  throw new Error('数据源返回了无法解析的内容')
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '').trim()
    if (!cleaned || cleaned === '--') return null
    const n = Number(cleaned)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function asText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(Math.trunc(value))
  return str(value)
}

function str(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim()
  if (!text || text === '--' || text === '-') return null
  return text
}

function rowNum(row: Record<string, unknown>, key: string): number | null {
  return num(row[key])
}

function pct(row: Record<string, unknown>, key: string): number | null {
  const n = rowNum(row, key)
  return n == null ? null : n / 100
}

function normCurrency(value: unknown, fallback: string): string {
  const s = String(value ?? '').toUpperCase()
  if (s.includes('USD') || s.includes('美元')) return 'USD'
  if (s.includes('HKD') || s.includes('港')) return 'HKD'
  if (s.includes('CNY') || s.includes('RMB') || s.includes('人民')) return 'CNY'
  return fallback
}

function quoteTime(raw: string | undefined): string | null {
  if (!raw) return null
  const compact = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(raw)
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]} ${compact[4]}:${compact[5]}`
  return raw.replace(/\//g, '-').slice(0, 16)
}

async function fetchTencent(symbols: string[]): Promise<Map<string, string[]>> {
  const unique = [...new Set(symbols.filter(Boolean))]
  if (!unique.length) return new Map()
  const res = await fetch(`https://qt.gtimg.cn/q=${unique.join(',')}`, {
    headers: { 'User-Agent': UA, Referer: 'https://gu.qq.com/' },
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error(`行情返回 ${res.status}`)
  const text = iconv.decode(Buffer.from(await res.arrayBuffer()), 'gbk')
  const map = new Map<string, string[]>()
  for (const part of text.split(';')) {
    const matched = /v_(\w+)="([^"]*)"/.exec(part)
    if (!matched || !matched[2]) continue
    map.set(matched[1], matched[2].split('~'))
  }
  return map
}

function at(fields: string[], index: number): number | null {
  return num(fields[index])
}

type Quote = {
  name: string | null
  price: number | null
  prevClose: number | null
  open: number | null
  high: number | null
  low: number | null
  change: number | null
  changePercent: number | null
  volume: number | null
  amount: number | null
  turnover: number | null
  quoteTime: string | null
  marketCap: number | null
  pe: number | null
  peDynamic: number | null
  pb: number | null
  eps: number | null
  dividendYield: number | null
  week52High: number | null
  week52Low: number | null
  currency: string
}

function parseQuote(kind: MarketKind, fields: string[] | undefined, fallbackCurrency: string): Quote | null {
  if (!fields || fields.length < 35) return null
  const price = at(fields, 3)
  const prevClose = at(fields, 4)
  const change = at(fields, 31)
  const changePercent = at(fields, 32)
  const capYi = at(fields, 45) ?? at(fields, 44)
  const base: Quote = {
    name: str(fields[1]),
    price,
    prevClose,
    open: at(fields, 5),
    high: at(fields, 33),
    low: at(fields, 34),
    change,
    changePercent: changePercent == null ? null : changePercent / 100,
    volume: null,
    amount: null,
    turnover: null,
    quoteTime: quoteTime(fields[30]),
    marketCap: capYi == null ? null : capYi * 1e8,
    pe: null,
    peDynamic: null,
    pb: null,
    eps: null,
    dividendYield: null,
    week52High: null,
    week52Low: null,
    currency: fallbackCurrency,
  }
  if (kind === 'A') {
    base.volume = at(fields, 6) == null ? null : (at(fields, 6) as number) * 100
    base.amount = at(fields, 37) == null ? null : (at(fields, 37) as number) * 10000
    base.turnover = at(fields, 38) == null ? null : (at(fields, 38) as number) / 100
    base.peDynamic = at(fields, 39)
    base.pe = at(fields, 52) ?? at(fields, 39)
    base.pb = at(fields, 46)
    base.week52High = at(fields, 67)
    base.week52Low = at(fields, 68)
    base.currency = normCurrency(fields[82], 'CNY')
  } else if (kind === 'HK') {
    base.volume = at(fields, 6)
    base.amount = at(fields, 37)
    base.pe = at(fields, 39)
    base.pb = at(fields, 58)
    const yieldPct = at(fields, 47)
    base.dividendYield = yieldPct == null ? null : yieldPct / 100
    base.week52High = at(fields, 48)
    base.week52Low = at(fields, 49)
    base.currency = normCurrency(fields[75], 'HKD')
  } else {
    base.volume = at(fields, 6)
    base.amount = at(fields, 37)
    base.pe = at(fields, 39)
    base.eps = at(fields, 47)
    base.week52High = at(fields, 48)
    base.week52Low = at(fields, 49)
    base.currency = normCurrency(fields[35], 'USD')
  }
  if (base.pe === 0) base.pe = null
  if (base.pb === 0) base.pb = null
  return base
}

const RANGE_LIMIT: Record<string, number> = {
  '1mo': 22,
  '3mo': 66,
  '6mo': 132,
  '1y': 260,
  '2y': 520,
  max: 800,
}

export function normalizeRange(range: string | null): string {
  if (range && range in RANGE_LIMIT) return range
  return '1y'
}

function rowToBar(date: unknown, open: unknown, close: unknown, high: unknown, low: unknown): Bar | null {
  const dateText = typeof date === 'string' ? date.slice(0, 10) : ''
  const openN = num(open)
  const closeN = num(close)
  const highN = num(high)
  const lowN = num(low)
  if (!dateText || openN == null || closeN == null || highN == null || lowN == null) return null
  return { date: dateText, open: openN, close: closeN, high: highN, low: lowN }
}

async function eastBars(secid: string, limit: number): Promise<Bar[]> {
  const url =
    `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${encodeURIComponent(secid)}` +
    `&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt=101&fqt=1&end=20500101&lmt=${limit}`
  const json = asRecord(await getJson(url, 'https://quote.eastmoney.com/'))
  const data = asRecord(json?.data)
  const klines = data?.klines
  if (!Array.isArray(klines)) return []
  return klines
    .map((line) => {
      if (typeof line !== 'string') return null
      const [date, open, close, high, low] = line.split(',')
      return rowToBar(date, open, close, high, low)
    })
    .filter((bar): bar is Bar => !!bar)
}

async function tencentBars(symbol: string, limit: number): Promise<Bar[]> {
  const url = `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${encodeURIComponent(symbol)},day,,,${limit},qfq`
  const json = asRecord(await getJson(url, 'https://gu.qq.com/'))
  const data = asRecord(json?.data)
  const node = asRecord(data?.[symbol])
  const rows = node?.qfqday ?? node?.day
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => (Array.isArray(row) ? rowToBar(row[0], row[1], row[2], row[3], row[4]) : null))
    .filter((bar): bar is Bar => !!bar)
}

export async function loadBars(secid: string, range: string): Promise<Bar[]> {
  const id = parseSecid(secid)
  if (!id) return []
  // 只缓存拿到数据的结果；两个源都失败时返回空数组，下次再试
  return cached(`bars:${id.secid}:${range}`, 60_000, async () => {
    const bars = await fetchBars(id, range)
    if (!bars.length) throw new Error('empty bars')
    return bars
  }).catch(() => [] as Bar[])
}

async function fetchBars(id: Identity, range: string): Promise<Bar[]> {
  const limit = RANGE_LIMIT[range] ?? 260
  const symbols = id.kind === 'US' ? [`us${id.code}.OQ`, `us${id.code}.N`] : [id.symbol]
  const [east, lists] = await Promise.all([
    eastBars(id.secid, limit).catch((error: unknown) => {
      console.error('[east-bars]', error instanceof Error ? error.message : error)
      return [] as Bar[]
    }),
    Promise.all(
      symbols.map((symbol) =>
        tencentBars(symbol, limit).catch((error: unknown) => {
          console.error('[tx-bars]', error instanceof Error ? error.message : error)
          return [] as Bar[]
        }),
      ),
    ),
  ])
  const tencent = lists.reduce((best, list) => (list.length > best.length ? list : best), [] as Bar[])
  return tencent.length >= east.length ? tencent : east
}

async function loadQuote(id: Identity): Promise<Quote | null> {
  const map = await fetchTencent([id.symbol])
  const fallback = id.kind === 'A' ? 'CNY' : id.kind === 'HK' ? 'HKD' : 'USD'
  return parseQuote(id.kind, map.get(id.symbol), fallback)
}

type Profile = {
  name: string | null
  fullName: string | null
  englishName: string | null
  industry: string | null
  region: string | null
  website: string | null
  employees: number | null
  chairman: string | null
  founded: string | null
  profile: string | null
  business: string | null
}

async function loadProfile(id: Identity): Promise<Profile | null> {
  if (id.kind === 'A') {
    const json = asRecord(
      await getJson(
        `https://emweb.securities.eastmoney.com/PC_HSF10/CompanySurvey/CompanySurveyAjax?code=${id.f10}`,
        'https://emweb.securities.eastmoney.com/',
      ),
    )
    const jb = asRecord(json?.jbzl)
    const fx = asRecord(json?.fxxg)
    if (!jb) return null
    return {
      name: str(jb.agjc),
      fullName: str(jb.gsmc),
      englishName: str(jb.ywmc),
      industry: str(jb.sshy) ?? str(jb.sszjhhy),
      region: str(jb.qy) ?? str(jb.zcdz),
      website: str(jb.gswz),
      employees: num(jb.gyrs),
      chairman: str(jb.dsz),
      founded: str(fx?.clrq),
      profile: str(jb.gsjj),
      business: str(jb.jyfw),
    }
  }
  if (id.kind === 'HK') {
    const json = asRecord(
      await getJson(
        `https://emweb.securities.eastmoney.com/PC_HKF10/CompanyProfile/PageAjax?code=${id.f10}`,
        'https://emweb.securities.eastmoney.com/',
      ),
    )
    const gs = asRecord(json?.gszl)
    const zq = asRecord(json?.zqzl)
    if (!gs) return null
    return {
      name: str(zq?.zqjc),
      fullName: str(gs.gsmc),
      englishName: str(gs.ywmc),
      industry: str(gs.sshy),
      region: str(gs.bgdz) ?? str(gs.zcd),
      website: str(gs.gswz),
      employees: num(gs.ygrs),
      chairman: str(gs.dsz),
      founded: str(gs.gsclrq)?.slice(0, 10) ?? null,
      profile: str(gs.gsjs),
      business: null,
    }
  }
  const json = asRecord(
    await getJson(
      `https://emweb.eastmoney.com/PC_USF10/CompanyInfo/PageAjax?fullCode=${id.f10}`,
      'https://emweb.eastmoney.com/',
    ),
  )
  const data = asRecord(json?.data)
  const list = data?.gszl
  const gs = Array.isArray(list) ? asRecord(list[0]) : asRecord(list)
  if (!gs) return null
  return {
    name: str(gs.SECURITYSHORTNAME),
    fullName: str(gs.COMPNAMECN) ?? str(gs.COMPNAME),
    englishName: str(gs.COMPNAME),
    industry: str(gs.INDUSTRY),
    region: str(gs.ADDRESS),
    website: str(gs.WEBSITE),
    employees: num(gs.EMPLOYNUM),
    chairman: str(gs.CHAIRMAN),
    founded: str(gs.FOUNDDATE)?.slice(0, 10) ?? null,
    profile: str(gs.COMPPROFILE),
    business: str(gs.MAINBUSIN),
  }
}

type Financials = {
  reportName: string | null
  reportCurrency: string | null
  revenue: number | null
  profit: number | null
  revenueGrowth: number | null
  profitGrowth: number | null
  grossMargin: number | null
  netMargin: number | null
  roe: number | null
  roa: number | null
  debtAsset: number | null
  currentRatio: number | null
  quickRatio: number | null
  operatingCashflow: number | null
  cash: number | null
  eps: number | null
  bps: number | null
  pe: number | null
  pb: number | null
  dividendYield: number | null
  employees: number | null
  annual: YearPoint[]
}

function reportLabel(row: Record<string, unknown>): string | null {
  const raw = str(row.REPORT_DATE_NAME) ?? str(row.REPORT_DATA_TYPE) ?? str(row.REPORT_TYPE)
  return raw ? raw.replace(/\s+/g, '') : null
}

function isAnnual(row: Record<string, unknown>, kind: MarketKind): boolean {
  const report = str(row.REPORT_TYPE) ?? ''
  const dateType = str(row.DATE_TYPE) ?? ''
  if (kind === 'US') return dateType === '年报' || report.includes('/FY')
  return report.includes('年报') && !report.includes('季')
}

function yearLabel(row: Record<string, unknown>): string {
  const date = str(row.REPORT_DATE) ?? str(row.STD_REPORT_DATE) ?? ''
  return date.slice(0, 4)
}

async function loadFinancialRows(id: Identity): Promise<Record<string, unknown>[]> {
  const report =
    id.kind === 'A'
      ? 'RPT_F10_FINANCE_MAINFINADATA'
      : id.kind === 'HK'
        ? 'RPT_HKF10_FN_MAININDICATOR'
        : 'RPT_USF10_FN_GMAININDICATOR'
  const params = new URLSearchParams({
    reportName: report,
    columns: 'ALL',
    filter: `(SECUCODE="${id.secucode}")`,
    pageNumber: '1',
    pageSize: '30',
    sortTypes: '-1',
    sortColumns: 'REPORT_DATE',
    source: 'HSF10',
    client: 'PC',
  })
  const json = asRecord(
    await getJson(`https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`, 'https://data.eastmoney.com/'),
  )
  const result = asRecord(json?.result)
  const rows = result?.data
  if (!Array.isArray(rows)) return []
  return rows.map(asRecord).filter((row): row is Record<string, unknown> => !!row)
}

function mapFinancials(kind: MarketKind, rows: Record<string, unknown>[]): Financials | null {
  const latest = (kind === 'US' ? rows.find((row) => isAnnual(row, kind)) : undefined) ?? rows[0]
  if (!latest) return null
  const annual = rows
    .filter((row) => isAnnual(row, kind))
    .map((row) => ({
      year: yearLabel(row),
      revenue:
        kind === 'A' ? rowNum(row, 'TOTALOPERATEREVE') : rowNum(row, 'OPERATE_INCOME'),
      profit:
        kind === 'A'
          ? rowNum(row, 'PARENTNETPROFIT')
          : kind === 'HK'
            ? rowNum(row, 'HOLDER_PROFIT')
            : rowNum(row, 'PARENT_HOLDER_NETPROFIT'),
    }))
    .filter((row) => row.year)
    .reverse()
    .slice(-5)

  if (kind === 'A') {
    return {
      reportName: reportLabel(latest),
      reportCurrency: normCurrency(latest.CURRENCY, 'CNY'),
      revenue: rowNum(latest, 'TOTALOPERATEREVE'),
      profit: rowNum(latest, 'PARENTNETPROFIT'),
      revenueGrowth: pct(latest, 'TOTALOPERATEREVETZ'),
      profitGrowth: pct(latest, 'PARENTNETPROFITTZ'),
      grossMargin: pct(latest, 'XSMLL'),
      netMargin: pct(latest, 'XSJLL'),
      roe: pct(latest, 'ROEJQ'),
      roa: pct(latest, 'ZZCJLL'),
      debtAsset: pct(latest, 'ZCFZL'),
      currentRatio: rowNum(latest, 'LD'),
      quickRatio: rowNum(latest, 'SD'),
      operatingCashflow: rowNum(latest, 'NETCASH_OPERATE_PK'),
      cash: null,
      eps: rowNum(latest, 'EPSJB'),
      bps: rowNum(latest, 'BPS'),
      pe: null,
      pb: null,
      dividendYield: null,
      employees: rowNum(latest, 'STAFF_NUM'),
      annual,
    }
  }
  if (kind === 'HK') {
    return {
      reportName: reportLabel(latest),
      reportCurrency: normCurrency(latest.CURRENCY, 'HKD'),
      revenue: rowNum(latest, 'OPERATE_INCOME'),
      profit: rowNum(latest, 'HOLDER_PROFIT'),
      revenueGrowth: pct(latest, 'OPERATE_INCOME_YOY'),
      profitGrowth: pct(latest, 'HOLDER_PROFIT_YOY'),
      grossMargin: pct(latest, 'GROSS_PROFIT_RATIO'),
      netMargin: pct(latest, 'NET_PROFIT_RATIO'),
      roe: pct(latest, 'ROE_AVG'),
      roa: pct(latest, 'ROA'),
      debtAsset: pct(latest, 'DEBT_ASSET_RATIO'),
      currentRatio: rowNum(latest, 'CURRENT_RATIO'),
      quickRatio: null,
      operatingCashflow: rowNum(latest, 'NETCASH_OPERATE'),
      cash: rowNum(latest, 'END_CASH'),
      eps: rowNum(latest, 'EPS_TTM') ?? rowNum(latest, 'BASIC_EPS'),
      bps: rowNum(latest, 'BPS'),
      pe: rowNum(latest, 'PE_TTM'),
      pb: rowNum(latest, 'PB_TTM'),
      dividendYield: pct(latest, 'DIVIDEND_RATE'),
      employees: null,
      annual,
    }
  }
  return {
    reportName: reportLabel(latest),
    reportCurrency: normCurrency(latest.CURRENCY_ABBR ?? latest.CURRENCY, 'USD'),
    revenue: rowNum(latest, 'OPERATE_INCOME'),
    profit: rowNum(latest, 'PARENT_HOLDER_NETPROFIT'),
    revenueGrowth: pct(latest, 'OPERATE_INCOME_YOY'),
    profitGrowth: pct(latest, 'PARENT_HOLDER_NETPROFIT_YOY'),
    grossMargin: pct(latest, 'GROSS_PROFIT_RATIO'),
    netMargin: pct(latest, 'NET_PROFIT_RATIO'),
    roe: pct(latest, 'ROE_AVG'),
    roa: pct(latest, 'ROA'),
    debtAsset: pct(latest, 'DEBT_ASSET_RATIO'),
    currentRatio: rowNum(latest, 'CURRENT_RATIO'),
    quickRatio: rowNum(latest, 'SPEED_RATIO'),
    operatingCashflow: rowNum(latest, 'NETCASH_OPERATE'),
    cash: null,
    eps: rowNum(latest, 'BASIC_EPS'),
    bps: null,
    pe: null,
    pb: null,
    dividendYield: null,
    employees: null,
    annual,
  }
}

async function loadForecast(id: Identity): Promise<Forecast | null> {
  if (id.kind !== 'A') return null
  const params = new URLSearchParams({
    reportName: 'RPT_WEB_RESPREDICT',
    columns: 'ALL',
    filter: `(SECURITY_CODE="${id.code}")`,
    pageNumber: '1',
    pageSize: '1',
    source: 'HSF10',
    client: 'PC',
  })
  const json = asRecord(
    await getJson(`https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`, 'https://data.eastmoney.com/'),
  )
  const result = asRecord(json?.result)
  const rows = result?.data
  const row = Array.isArray(rows) ? asRecord(rows[0]) : null
  if (!row) return null
  const years = [1, 2, 3, 4]
    .map((i) => ({
      year: asText(row[`YEAR${i}`]) ?? '',
      mark: asText(row[`YEAR_MARK${i}`]) ?? '',
      eps: rowNum(row, `EPS${i}`),
    }))
    .filter((item) => item.year)
  if (!years.length && rowNum(row, 'RATING_ORG_NUM') == null) return null
  return {
    orgCount: rowNum(row, 'RATING_ORG_NUM'),
    buy: rowNum(row, 'RATING_BUY_NUM'),
    overweight: rowNum(row, 'RATING_ADD_NUM'),
    neutral: rowNum(row, 'RATING_NEUTRAL_NUM'),
    reduce: rowNum(row, 'RATING_REDUCE_NUM'),
    sell: rowNum(row, 'RATING_SELL_NUM'),
    targetLow: rowNum(row, 'DEC_AIMPRICEMIN'),
    targetHigh: rowNum(row, 'DEC_AIMPRICEMAX'),
    years,
  }
}

type SegmentRow = {
  date: string
  period: string
  annual: boolean
  kind: 'product' | 'region'
  name: string
  revenue: number | null
  ratio: number | null
  margin: number | null
  currency: string | null
}

const SEGMENT_TOTALS = new Set(['合计', '总计', '合并', '抵消', '合并抵消'])
const SEGMENT_LIMIT = 7

async function datacenterRows(report: string, filter: string, pageSize: number): Promise<Record<string, unknown>[]> {
  const params = new URLSearchParams({
    reportName: report,
    columns: 'ALL',
    filter,
    pageNumber: '1',
    pageSize: String(pageSize),
    sortTypes: '-1',
    sortColumns: 'REPORT_DATE',
    source: 'HSF10',
    client: 'PC',
  })
  const json = asRecord(
    await getJson(`https://datacenter.eastmoney.com/securities/api/data/v1/get?${params}`, 'https://data.eastmoney.com/'),
  )
  const rows = asRecord(json?.result)?.data
  if (!Array.isArray(rows)) return []
  return rows.map(asRecord).filter((row): row is Record<string, unknown> => !!row)
}

function quarterPeriod(date: string): string {
  const suffix: Record<string, string> = { '03-31': '一季报', '06-30': '中报', '09-30': '三季报', '12-31': '年报' }
  return `${date.slice(0, 4)}${suffix[date.slice(5, 10)] ?? date.slice(5, 10)}`
}

function segmentMargin(row: Record<string, unknown>, revenue: number | null): number | null {
  const ratio = rowNum(row, 'GROSS_RPOFIT_RATIO')
  if (ratio != null) return ratio
  const gross = rowNum(row, 'GROSS_RPOFIT')
  if (gross != null && revenue != null && revenue > 0) return gross / revenue
  return null
}

async function loadSegmentRows(id: Identity): Promise<SegmentRow[]> {
  if (id.kind === 'A') {
    const rows = await datacenterRows('RPT_F10_FN_MAINOP', `(SECUCODE="${id.secucode}")`, 200)
    return rows.flatMap((row): SegmentRow[] => {
      const type = asText(row.MAINOP_TYPE)
      const date = str(row.REPORT_DATE)?.slice(0, 10)
      const name = str(row.ITEM_NAME)
      if ((type !== '2' && type !== '3') || !date || !name) return []
      const revenue = rowNum(row, 'MAIN_BUSINESS_INCOME')
      return [
        {
          date,
          period: quarterPeriod(date),
          annual: date.endsWith('12-31'),
          kind: type === '2' ? 'product' : 'region',
          name,
          revenue,
          ratio: rowNum(row, 'MBI_RATIO'),
          margin: segmentMargin(row, revenue),
          currency: 'CNY',
        },
      ]
    })
  }
  const prefix = id.kind === 'HK' ? 'RPT_HKF10_INFO_' : 'RPT_USF10_INFO_'
  const filter = `(SECUCODE="${id.secucode}")`
  const [products, regions] = await Promise.all([
    datacenterRows(`${prefix}PRODUCTSTRUCTURE`, filter, 80),
    datacenterRows(`${prefix}REGIONSTRUCTURE`, filter, 80),
  ])
  const map = (rows: Record<string, unknown>[], kind: SegmentRow['kind']) =>
    rows.flatMap((row): SegmentRow[] => {
      const date = str(row.REPORT_DATE)?.slice(0, 10)
      const name =
        kind === 'product'
          ? (str(row.PRODUCT_NAME_SIMPLE) ?? str(row.PRODUCT_NAME))
          : (str(row.REGION_NAME_SIMPLE) ?? str(row.REGION_NAME))
      if (!date || !name || asText(row.IS_TOTAL) === '1') return []
      const period = str(row.REPORT_NAME)?.replace(/\s+/g, '') ?? quarterPeriod(date)
      const revenue = rowNum(row, 'MAIN_BUSINESS_INCOME')
      return [
        {
          date,
          period,
          annual: period.includes('年报'),
          kind,
          name,
          revenue,
          ratio: rowNum(row, 'MBI_RATIO'),
          margin: segmentMargin(row, revenue),
          currency: normCurrency(row.CURRENCY, id.kind === 'HK' ? 'HKD' : 'USD'),
        },
      ]
    })
  return [...map(products, 'product'), ...map(regions, 'region')]
}

function toGroup(rows: SegmentRow[]): SegmentGroup | null {
  const usable = rows.filter(
    (row) => !SEGMENT_TOTALS.has(row.name) && ((row.revenue != null && row.revenue > 0) || (row.revenue == null && (row.ratio ?? 0) > 0)),
  )
  if (!usable.length) return null
  const allRevenue = usable.every((row) => row.revenue != null)
  const total = allRevenue ? usable.reduce((sum, row) => sum + (row.revenue ?? 0), 0) : 0
  let items: Segment[] = usable
    .map((row) => ({
      name: row.name,
      revenue: row.revenue,
      ratio: allRevenue && total > 0 ? (row.revenue ?? 0) / total : (row.ratio ?? 0),
      margin: row.margin,
    }))
    .sort((a, b) => b.ratio - a.ratio)
  if (items.length > SEGMENT_LIMIT) {
    const kept = items.slice(0, SEGMENT_LIMIT - 1)
    const rest = items.slice(SEGMENT_LIMIT - 1)
    kept.push({
      name: '其他',
      revenue: rest.every((item) => item.revenue != null) ? rest.reduce((sum, item) => sum + (item.revenue ?? 0), 0) : null,
      ratio: rest.reduce((sum, item) => sum + item.ratio, 0),
      margin: null,
    })
    items = kept
  }
  return { period: rows[0].period, items }
}

function latestGroup(rows: SegmentRow[]): SegmentGroup | null {
  const dates = [...new Set(rows.map((row) => row.date))].sort().reverse()
  for (const date of dates) {
    const group = toGroup(rows.filter((row) => row.date === date))
    if (group && group.items.length >= 1) return group
  }
  return null
}

async function loadMix(id: Identity): Promise<BusinessMix | null> {
  const rows = await loadSegmentRows(id)
  const products = rows.filter((row) => row.kind === 'product')
  const regions = rows.filter((row) => row.kind === 'region')
  const product = latestGroup(products)
  const region = latestGroup(regions)
  if (!product && !region) return null

  let marginPeriod: string | null = null
  const productDate = products.find((row) => row.period === product?.period)?.date
  if (product && productDate && product.items.every((item) => item.margin == null)) {
    const oldest = Date.parse(productDate) - 400 * 86_400_000
    const dates = [
      ...new Set(products.filter((row) => row.margin != null && Date.parse(row.date) >= oldest).map((row) => row.date)),
    ]
      .sort()
      .reverse()
    const source = dates.length ? products.filter((row) => row.date === dates[0]) : []
    if (source.length) {
      const byName = new Map(source.map((row) => [row.name, row.margin]))
      product.items = product.items.map((item) => ({ ...item, margin: byName.get(item.name) ?? null }))
      if (product.items.some((item) => item.margin != null)) marginPeriod = source[0].period
    }
  }

  const annualDates = [...new Set(products.filter((row) => row.annual).map((row) => row.date))].sort().reverse().slice(0, 5)
  const history = annualDates
    .map((date) => toGroup(products.filter((row) => row.date === date)))
    .filter((group): group is SegmentGroup => !!group)
    .reverse()
  if (history.length < 2) history.length = 0

  return {
    currency: rows.find((row) => row.currency)?.currency ?? null,
    product,
    region,
    history,
    marginPeriod,
  }
}

function pick<T>(...values: (T | null | undefined)[]): T | null {
  for (const value of values) {
    if (value != null && value !== '') return value
  }
  return null
}

async function settle<T>(label: string, task: Promise<T>): Promise<T | null> {
  try {
    return await task
  } catch (error) {
    console.error(`[${label}]`, error instanceof Error ? error.message : error)
    return null
  }
}

export async function loadCompany(secid: string): Promise<Company> {
  const id = parseSecid(secid)
  if (!id) throw new Error('代码格式不正确')
  return cached(`company:${id.secid}`, 45_000, async () => {
    const [quote, profile, rows, forecast, mix, bars] = await Promise.all([
      settle('quote', loadQuote(id)),
      settle('profile', loadProfile(id)),
      settle('financials', loadFinancialRows(id)),
      settle('forecast', loadForecast(id)),
      settle('mix', loadMix(id)),
      settle('bars', loadBars(id.secid, '1y')),
    ])
    const financials = rows ? mapFinancials(id.kind, rows) : null
    const series = bars ?? []
    const last = series[series.length - 1]
    const price = pick(quote?.price, last?.close)
    const name = pick(profile?.name, quote?.name, id.code)
    if (!name || (price == null && !profile && !financials)) {
      throw new Error('没有找到这家公司的公开数据')
    }
    let weekHigh = quote?.week52High ?? null
    let weekLow = quote?.week52Low ?? null
    if (series.length >= 60) {
      weekHigh = Math.max(...series.map((bar) => bar.high))
      weekLow = Math.min(...series.map((bar) => bar.low))
    }
    return {
      secid: id.secid,
      code: id.code,
      name,
      fullName: profile?.fullName ?? null,
      englishName: profile?.englishName ?? null,
      kind: id.kind,
      exchange: id.exchange,
      currency: quote?.currency ?? (id.kind === 'A' ? 'CNY' : id.kind === 'HK' ? 'HKD' : 'USD'),
      reportCurrency: financials?.reportCurrency ?? null,
      industry: profile?.industry ?? null,
      region: profile?.region ?? null,
      website: profile?.website ?? null,
      employees: pick(profile?.employees, financials?.employees),
      chairman: profile?.chairman ?? null,
      founded: profile?.founded ?? null,
      profile: profile?.profile ?? null,
      business: profile?.business ?? null,
      price,
      prevClose: quote?.prevClose ?? null,
      open: quote?.open ?? last?.open ?? null,
      high: quote?.high ?? last?.high ?? null,
      low: quote?.low ?? last?.low ?? null,
      change: quote?.change ?? null,
      changePercent: quote?.changePercent ?? null,
      volume: quote?.volume ?? null,
      amount: quote?.amount ?? null,
      turnover: quote?.turnover ?? null,
      quoteTime: quote?.quoteTime ?? (last ? `${last.date} 收盘` : null),
      marketCap: quote?.marketCap ?? null,
      pe: pick(quote?.pe, financials?.pe),
      peDynamic: quote?.peDynamic ?? null,
      pb: pick(quote?.pb, financials?.pb),
      eps: pick(financials?.eps, quote?.eps),
      bps: financials?.bps ?? null,
      dividendYield: pick(financials?.dividendYield, quote?.dividendYield),
      week52High: weekHigh,
      week52Low: weekLow,
      reportName: financials?.reportName ?? null,
      revenue: financials?.revenue ?? null,
      profit: financials?.profit ?? null,
      revenueGrowth: financials?.revenueGrowth ?? null,
      profitGrowth: financials?.profitGrowth ?? null,
      grossMargin: financials?.grossMargin ?? null,
      netMargin: financials?.netMargin ?? null,
      roe: financials?.roe ?? null,
      roa: financials?.roa ?? null,
      debtAsset: financials?.debtAsset ?? null,
      currentRatio: financials?.currentRatio ?? null,
      quickRatio: financials?.quickRatio ?? null,
      operatingCashflow: financials?.operatingCashflow ?? null,
      cash: financials?.cash ?? null,
      annual: financials?.annual ?? [],
      forecast,
      mix,
      bars: series,
    }
  })
}

export async function searchCompanies(query: string): Promise<SearchHit[]> {
  const q = query.trim().slice(0, 40)
  if (!q) return []
  return cached(`search:${q.toLowerCase()}`, 20_000, async () => {
    const url =
      'https://search-codetable.eastmoney.com/codetable/search/web?client=web&clientType=webSuggest&clientVersion=lastest&keyword=' +
      encodeURIComponent(q) +
      '&pageIndex=1&pageSize=12'
    const json = asRecord(await getJson(url, 'https://quote.eastmoney.com/'))
    const rows = json?.result
    if (!Array.isArray(rows)) return []
    const hits: SearchHit[] = []
    const seen = new Set<string>()
    for (const item of rows) {
      const row = asRecord(item)
      if (!row) continue
      const code = str(row.code)
      const name = str(row.shortName)
      const market = num(row.market)
      const typeName = str(row.securityTypeName)
      const smallType = num(row.smallType)
      if (!code || !name || market == null || !typeName) continue
      if (smallType === 6 || name.endsWith('-R') || name.endsWith('-WR')) continue
      if (typeName !== '沪A' && typeName !== '深A' && typeName !== '京A' && typeName !== '港股' && typeName !== '美股') continue
      if (!/etf|基金/i.test(q) && /ETF|做多|做空/.test(name)) continue
      const id = parseSecid(`${market}.${code}`)
      if (!id || seen.has(id.secid)) continue
      seen.add(id.secid)
      const kind: MarketKind = typeName === '港股' ? 'HK' : typeName === '美股' ? 'US' : 'A'
      hits.push({
        secid: id.secid,
        code: id.code,
        name,
        exchange: id.exchange,
        marketLabel: typeName,
        kind,
      })
      if (hits.length >= 8) break
    }
    return hits
  })
}

export async function loadQuotes(secids: string[]): Promise<QuoteLite[]> {
  const ids = secids.map(parseSecid).filter((id): id is Identity => !!id).slice(0, 12)
  if (!ids.length) return []
  const key = `quotes:${ids.map((id) => id.secid).join(',')}`
  return cached(key, 10_000, async () => {
    const map = await fetchTencent(ids.map((id) => id.symbol))
    return ids.map((id) => {
      const fallback = id.kind === 'A' ? 'CNY' : id.kind === 'HK' ? 'HKD' : 'USD'
      const quote = parseQuote(id.kind, map.get(id.symbol), fallback)
      return {
        secid: id.secid,
        name: quote?.name ?? id.code,
        price: quote?.price ?? null,
        changePercent: quote?.changePercent ?? null,
        currency: quote?.currency ?? fallback,
      }
    })
  })
}
