export type MarketKind = 'A' | 'HK' | 'US'

export type Bar = {
  date: string
  open: number
  close: number
  high: number
  low: number
}

export type YearPoint = {
  year: string
  revenue: number | null
  profit: number | null
}

export type ForecastYear = {
  year: string
  mark: string
  eps: number | null
}

export type Forecast = {
  orgCount: number | null
  buy: number | null
  overweight: number | null
  neutral: number | null
  reduce: number | null
  sell: number | null
  targetLow: number | null
  targetHigh: number | null
  years: ForecastYear[]
}

export type Segment = {
  name: string
  revenue: number | null
  ratio: number
  margin: number | null
}

export type SegmentGroup = {
  period: string
  items: Segment[]
}

export type BusinessMix = {
  currency: string | null
  product: SegmentGroup | null
  region: SegmentGroup | null
  history: SegmentGroup[]
  marginPeriod: string | null
}

export type Company = {
  secid: string
  code: string
  name: string
  fullName: string | null
  englishName: string | null
  kind: MarketKind
  exchange: string
  currency: string
  reportCurrency: string | null
  industry: string | null
  region: string | null
  website: string | null
  employees: number | null
  chairman: string | null
  founded: string | null
  profile: string | null
  business: string | null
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
  bps: number | null
  dividendYield: number | null
  week52High: number | null
  week52Low: number | null
  reportName: string | null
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
  annual: YearPoint[]
  forecast: Forecast | null
  mix: BusinessMix | null
  bars: Bar[]
}

export type SearchHit = {
  secid: string
  code: string
  name: string
  exchange: string
  marketLabel: string
  kind: MarketKind
}

export type QuoteLite = {
  secid: string
  name: string
  price: number | null
  changePercent: number | null
  currency: string
}

/** 单个期权合约的报价与推算指标；缺失一律为 null */
export type OptionQuote = {
  last: number | null
  change: number | null
  bid: number | null
  ask: number | null
  volume: number | null
  openInterest: number | null
  /** 隐含波动率（小数，0.32 = 32%），由买卖中间价反推 */
  iv: number | null
  delta: number | null
  gamma: number | null
  /** 每过一天的权利金变化 */
  theta: number | null
  /** 隐含波动率变动 1 个百分点的权利金变化 */
  vega: number | null
}

export type OptionRow = { strike: number; call: OptionQuote; put: OptionQuote }

export type OptionExpiry = {
  /** YYYY-MM-DD */
  date: string
  /** 距到期自然日 */
  days: number
  rows: OptionRow[]
}

export type OptionChain = {
  symbol: string
  /** 标的最新价 */
  underlying: number | null
  /** 数据源给的报价时间（美东） */
  asOf: string | null
  /** 可选的到期月份分组；value 传回接口的 month 参数 */
  months: { label: string; value: string }[]
  month: string
  expiries: OptionExpiry[]
  /** 推算希腊字母用的无风险利率 */
  rate: number
}
