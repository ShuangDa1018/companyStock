export type MarketKind = 'A' | 'HK' | 'US'

export type Bar = {
  date: string
  open: number
  close: number
  high: number
  low: number
  /** 成交量；源没给时缺省 */
  volume?: number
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
  /** 展示用的财年说明（美股财年不一定按自然年结束） */
  label?: string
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
  /** 目标价均值；没有时用区间中值 */
  targetMean?: number | null
  /** 数据来源与口径说明 */
  source?: string
  years: ForecastYear[]
}

/** 一次分红方案（A 股） */
export type Dividend = {
  /** 对应的报告期 YYYY-MM-DD */
  period: string
  /** 每股派现（税前，元） */
  perShare: number
  progress: string
  exDate: string | null
}

export type Segment = {
  name: string
  revenue: number | null
  ratio: number
  margin: number | null
  /** 上一项的明细（“其中”），不参与加总 */
  sub?: boolean
}

export type SegmentGroup = {
  period: string
  /** 报告期截止日 YYYY-MM-DD */
  date: string
  items: Segment[]
}

export type BusinessMix = {
  currency: string | null
  product: SegmentGroup | null
  region: SegmentGroup | null
  history: SegmentGroup[]
  marginPeriod: string | null
  /** 口径提示，如分部合计含内部交易、高于公司总营收 */
  note: string | null
  /**
   * 分部合计明显高于合并营收（含集团内部交易）时的两个合计，币种同 currency。
   * 此时 product 的 ratio 是“占合并营收”，加起来会超过 100%，不能画成流向图。
   */
  internal: { gross: number; revenue: number } | null
}

export type ProductMetric = { name: string; value: string; period: string }

/** A 股：公司披露的主营产品和经营数据（同花顺 F10） */
export type ProductInfo = {
  business: string | null
  /** 产品类型原文（名称里可能自带“、”，不拆） */
  types: string | null
  names: string[]
  /** 产量、销量、产能、市占率等，每项取最新一期 */
  metrics: ProductMetric[]
  url: string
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
  /** 最新报告覆盖的月数；收益率（ROE/ROA）已按它年化 */
  periodMonths: number | null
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
  /** 最近几次分红，新的在前；港美股为空 */
  dividends: Dividend[]
  mix: BusinessMix | null
  /** 仅 A 股 */
  products: ProductInfo | null
  bars: Bar[]
}

export type SearchHit = {
  secid: string
  code: string
  name: string
  exchange: string
  marketLabel: string
  kind: MarketKind
  /** 美股的英文名（Nasdaq 列表），英文模式显示 */
  nameEn?: string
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

/** 同行里的一家公司。HK/US 数据源只给市值、市盈率、市净率，其余为 null */
export type Peer = {
  secid: string
  code: string
  name: string
  /** 美股同行的英文名（Nasdaq 列表），英文模式显示 */
  nameEn?: string
  /** 是否是当前查看的公司 */
  self: boolean
  marketCap: number | null
  /** 滚动市盈率（TTM），亏损为负 */
  pe: number | null
  pb: number | null
  /** 最新报告期营收（A 股为年初至今累计） */
  revenue: number | null
  revenueGrowth: number | null
  netMargin: number | null
  /** 已按报告期年化 */
  roe: number | null
  /** 直接对手时：在哪块业务上竞争（中英各一份，前端按语言取） */
  rivalry?: { zh: string; en: string }
}

export type InsightPoint = { title: string; text: string }

/** 公司画像：做什么、靠什么、和谁比。各字段缺失时为 null / 空数组 */
/** 个股新闻：只有标题、时间（北京时间）和原文链接 */
export type NewsItem = {
  id: string
  title: string
  /** 中文源是“YYYY-MM-DD HH:mm:ss”（北京时间）；英文源只有日期“YYYY-MM-DD” */
  time: string
  url: string
  source?: string
}

/** 美股英文模式用的 Nasdaq 原文资料 */
export type UsEnglish = {
  name: string | null
  description: string | null
  industry: string | null
  sector: string | null
  url: string | null
}

export type Insight = {
  /** 一句话主营（A 股来自公司披露的主营业务要点） */
  headline: string | null
  /** 主营业务与经营模式说明 */
  summary: string | null
  /** 行业背景 */
  industryNote: InsightPoint | null
  /** 核心竞争力 */
  strengths: InsightPoint[]
  /** 概念、题材标签（已去掉指数成分、资金流向之类的泛标签） */
  tags: string[]
  /**
   * 同行口径：所属行业板块；source 是口径出处，页面上注明。
   * code 为 'rivals' 时 peers 是按主营业务整理的直接对手，不是行业分类
   */
  board: {
    code: string
    name: string
    broad: boolean
    source: string
    /** 竞品由 AI 生成时的生成日期 YYYY-MM-DD；人工整理或行业分类时没有 */
    generated?: string
  } | null
  /** 同行（含自己），按市值从大到小，最多 PEER_LIMIT 家 */
  peers: Peer[]
  /** 板块里的公司总数（含自己） */
  peerTotal: number | null
  /** 市值在板块里的名次，1 起；算不出为 null */
  rank: number | null
  /** 同行数据带哪些字段 */
  fields: { growth: boolean; margin: boolean; roe: boolean; revenue: boolean }
}

/** /api/ranking：美股长线排行榜（backend/internal/market/ranking.go） */
export type RankItem = {
  secid: string
  code: string
  /** 中文简称 */
  name: string
  /** 英文名（Nasdaq） */
  nameEn: string
  /** Nasdaq 大类板块，英文原文，如 Technology、Finance；可能为空 */
  sector: string
  industry: string
  industryZh: string
  marketCap: number | null
  price: number | null
  changePercent: number | null
  currency: string
  score: number | null
  factors: Record<'valuation' | 'profit' | 'growth' | 'health' | 'entry' | 'consensus', number | null>
  /** 在整份榜单里的名次，从 1 开始 */
  rank: number
}

/** 行业热力图的一格：只有行情和板块，不含评分（/api/heatmap，公开） */
export type HeatItem = Pick<RankItem, 'secid' | 'code' | 'name' | 'nameEn' | 'sector' | 'marketCap' | 'changePercent'>

export type Heatmap = {
  market: 'us'
  asOf: string
  items: HeatItem[]
  building?: { done: number; total: number }
}

export type Ranking = {
  market: 'us'
  /** 对应的美股交易日（纽约时间），还没算过时为空 */
  asOf: string
  updatedAt: string
  pool: number
  failed: number
  items: RankItem[]
  /** 正在计算时的进度 */
  building?: { done: number; total: number }
  /** 整份榜单的家数 */
  total: number
  /** 未登录的预览：items 只有排名最后的几家 */
  locked?: boolean
  /** 登录但不是会员：前几名锁住，items 从第 lockedTop+1 名开始 */
  lockedTop?: number
}

/** 行业分析用的个股原始指标（backend/internal/market/industry.go RankMetrics），比例为小数 */
export type RankMetrics = {
  pe: number | null
  forwardPE: number | null
  pb: number | null
  dividendYield: number | null
  revenueGrowth: number | null
  profitGrowth: number | null
  forwardGrowth: number | null
  grossMargin: number | null
  netMargin: number | null
  roe: number | null
  debtAsset: number | null
  currentRatio: number | null
  cashConversion: number | null
  ret1m: number | null
  ret3m: number | null
  ret6m: number | null
  ret1y: number | null
  rangePos: number | null
  aboveMA200: boolean | null
  analysts: number | null
  positive: number | null
  upside: number | null
  financial?: boolean
}

export type IndustryDimId = 'growth' | 'profit' | 'valuation' | 'momentum' | 'health' | 'consensus'

export type IndustryStatKey =
  | 'pe' | 'peAggregate' | 'forwardPE' | 'pb' | 'dividendYield'
  | 'revenueGrowth' | 'profitGrowth' | 'forwardGrowth'
  | 'grossMargin' | 'netMargin' | 'roe'
  | 'debtAsset' | 'currentRatio' | 'cashConversion'
  | 'ret1m' | 'ret3m' | 'ret6m' | 'ret1y' | 'rangePos' | 'aboveMA200'
  | 'upside' | 'positive' | 'analysts'
  | 'revenueUp' | 'profitUp' | 'lossShare' | 'goodShare' | 'weakShare' | 'medianScore' | 'avgScore'
  | 'top3Share' | 'hhi'

/** 一个板块 / 细分行业 / 全市场的汇总 */
export type IndustryGroup = {
  key: string
  /** 细分行业中文名；板块由前端按 key 翻译 */
  name: string
  nameEn: string
  count: number
  marketCap: number
  capShare: number
  changePercent: number | null
  score: number | null
  dims: Record<IndustryDimId, number | null>
  /** 样本少于 3 家：分数仅供参考，不参与排名 */
  thin: boolean
  /** 同级里的名次，thin 时为 0 */
  rank: number
  stats: Partial<Record<IndustryStatKey, number | null>>
  leaders: string[]
}

export type IndustrySector = IndustryGroup & { subs: IndustryGroup[] }

export type IndustryCompany = Omit<RankItem, 'factors'> & {
  factors: Partial<RankItem['factors']>
  metrics?: RankMetrics
}

/** /api/industries：一个市场的行业分析 */
export type IndustryReport = {
  market: 'us' | 'cn'
  asOf: string
  updatedAt: string
  pool: number
  overall: IndustryGroup
  sectors: IndustrySector[]
  companies: IndustryCompany[]
  /** 未登录：companies 不含个股分数和名次 */
  locked?: boolean
  building?: { done: number; total: number }
}
