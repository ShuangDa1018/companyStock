import type { Company } from '../../shared/types'
import { formatPct, formatPrice, formatYoY } from './format'

export const FACTORS = [
  {
    id: 'valuation',
    name: '估值',
    weight: 0.22,
    question: '按现在的盈利，这价格贵不贵？',
    how: '看滚动市盈率（最近四个季度）。有一致预期时，和未来一年的预期市盈率各看一半；下半年起，预期改看下一个财年。利润增速不低于 8% 时用 PEG 修正，增速优先取机构预期的下一年增速，没有时才用最新财报同比（封顶 50%，避免低基数把 PEG 压得过低）。市净率只做小幅加减。最新报告期亏损时不做 PEG 修正，估值分封顶 40。',
  },
  {
    id: 'profit',
    name: '盈利',
    weight: 0.2,
    question: '这门生意赚不赚钱？',
    how: '看毛利率、净利率、净资产收益率和总资产收益率。季报、中报里的收益率是累计数，先按月份年化再比较。收益率高到异常时分数封顶，避免回购和杠杆把分数刷满。',
  },
  {
    id: 'growth',
    name: '成长',
    weight: 0.18,
    question: '营收和利润还在增长吗？',
    how: '用最新报告相对上年同期的营收增速和利润增速。两项都有就取平均。',
  },
  {
    id: 'health',
    name: '财务',
    weight: 0.16,
    question: '账上扛不扛得住？',
    how: '看资产负债率、流动比率，以及经营现金流能不能覆盖利润。负债高又缺短期偿债能力时，分数会被压住。银行、保险、券商的负债本身就是业务，这几项对它们不适用，财务项不参与评分。',
  },
  {
    id: 'entry',
    name: '买点',
    weight: 0.12,
    question: '现在买，是买在高位还是低位？',
    how: '看现价处在近一年高低点的什么位置。越靠近高点分越低。跌破 200 日均线时，不因为跌了就加分。',
  },
  {
    id: 'consensus',
    name: '预期',
    weight: 0.12,
    question: '机构和目标价怎么说？',
    how: '看评级里买入和增持的比例，以及目标价区间中值相对现价的空间。没有一致预期时，这项不参与。',
  },
] as const

export const VERDICT_BANDS = [
  { label: '值得买', range: '78–100', text: '生意、价格和财务没有明显硬伤，现价留有余地。' },
  { label: '可以买', range: '66–77', text: '整体说得通，但至少有一项不算便宜，或者不算强。' },
  { label: '先观望', range: '52–65', text: '好坏掺在一起，更适合等价格或基本面再清楚一点。' },
  { label: '偏谨慎', range: '38–51', text: '估值、增长或财务里已经有明显短板。' },
  { label: '先别买', range: '0–37', text: '多项指标同时偏弱，现价看不到安全垫。' },
]

export type Factor = {
  id: (typeof FACTORS)[number]['id']
  name: string
  weight: number
  score: number | null
  note: string
}

export type ScoreTone = 'good' | 'mid' | 'bad'

export type ScoreResult = {
  score: number | null
  verdict: string
  tone: ScoreTone
  lead: string
  factors: Factor[]
}

export type PriceSpan = {
  pos: number
  high: number
  low: number
  ma200: number | null
}

type Point = { at: number; score: number }

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value))
}

function along(value: number, points: Point[]): number {
  const sorted = [...points].sort((a, b) => a.at - b.at)
  if (value <= sorted[0].at) return sorted[0].score
  for (let i = 1; i < sorted.length; i += 1) {
    const left = sorted[i - 1]
    const right = sorted[i]
    if (value <= right.at) {
      const t = (value - left.at) / (right.at - left.at)
      return left.score + (right.score - left.score) * t
    }
  }
  return sorted[sorted.length - 1].score
}

function average(values: number[]): number | null {
  if (!values.length) return null
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function meta(id: Factor['id']): Pick<Factor, 'id' | 'name' | 'weight'> {
  const factor = FACTORS.find((item) => item.id === id)
  if (!factor) throw new Error(id)
  return { id: factor.id, name: factor.name, weight: factor.weight }
}

function peScore(pe: number): number {
  return along(pe, [
    { at: 8, score: 92 },
    { at: 14, score: 82 },
    { at: 20, score: 70 },
    { at: 28, score: 56 },
    { at: 40, score: 38 },
    { at: 60, score: 22 },
    { at: 90, score: 12 },
  ])
}

/**
 * 预期市盈率用哪一年：上半年用当年预期；下半年当年已经过半，
 * 再用当年预期就和滚动市盈率差不多，所以改看下一年。
 */
function forwardYear(company: Company, now = new Date()) {
  const years = company.forecast?.years.filter((item) => item.mark === 'E' && item.eps != null && item.eps > 0) ?? []
  if (!years.length) return null
  const current = now.getFullYear()
  const minYear = now.getMonth() >= 6 ? current + 1 : current
  return years.find((item) => Number(item.year) >= minYear) ?? years[years.length - 1]
}

export function forwardPe(company: Company): { pe: number; year: string } | null {
  const price = company.price
  const next = forwardYear(company)
  if (price == null || price <= 0 || !next?.eps) return null
  return { pe: price / next.eps, year: next.year }
}

/** 机构预期的下一年每股收益增速（预期年 → 再下一年）。 */
function forwardGrowth(company: Company): { growth: number; label: string } | null {
  const years = company.forecast?.years ?? []
  const base = forwardYear(company)
  if (!base?.eps) return null
  const next = years.find((item) => Number(item.year) === Number(base.year) + 1 && item.eps != null && item.eps > 0)
  if (!next?.eps) return null
  return { growth: next.eps / base.eps - 1, label: `${base.year}→${next.year} 年预期每股收益增速` }
}

const FINANCIAL = /银行|保险|证券|券商|信托|多元金融|资本市场|金融服务|期货/

export function isFinancial(company: Company): boolean {
  return company.industry != null && FINANCIAL.test(company.industry)
}

export function priceSpan(company: Company): PriceSpan | null {
  const high = company.week52High
  const low = company.week52Low
  const price = company.price
  if (price == null || high == null || low == null || high <= low) return null
  const pos = Math.max(0, Math.min(1, (price - low) / (high - low)))
  let ma200: number | null = null
  if (company.bars.length >= 200) {
    const slice = company.bars.slice(-200)
    ma200 = slice.reduce((sum, bar) => sum + bar.close, 0) / slice.length
  }
  return { pos, high, low, ma200 }
}

function scoreValuation(company: Company): Factor {
  const base = meta('valuation')
  const trailing = company.pe != null && company.pe > 0 ? company.pe : null
  const forward = forwardPe(company)
  const losing =
    (company.netMargin != null && company.netMargin < 0) ||
    (company.profit != null && company.profit < 0) ||
    (company.pe != null && company.pe < 0)
  if (trailing == null && forward == null) {
    if (losing) {
      return { ...base, score: 24, note: '最新报告仍在亏损，市盈率没有参考意义，估值按高风险记。' }
    }
    return { ...base, score: null, note: '没有可用的市盈率，这项不参与评分。' }
  }
  const anchor = trailing ?? forward?.pe ?? 0
  let score = peScore(anchor)
  if (trailing != null && forward != null) score = peScore(trailing) * 0.55 + peScore(forward.pe) * 0.45
  const bits: string[] = []
  if (trailing != null) bits.push(`市盈率 ${trailing.toFixed(1)} 倍`)
  if (forward != null) bits.push(`${forward.year} 年一致预期对应的市盈率 ${forward.pe.toFixed(1)} 倍`)
  const expected = forwardGrowth(company)
  const growth = expected ? expected.growth : company.profitGrowth == null ? null : Math.min(company.profitGrowth, 0.5)
  const pegPe = expected && forward ? forward.pe : anchor
  // 最新报告期亏损时，估值只靠预期撑着：不给 PEG 加分
  if (!losing && growth != null && growth >= 0.08) {
    const peg = pegPe / (growth * 100)
    if (peg > 0 && peg < 6) {
      const pegScore = along(peg, [
        { at: 0.6, score: 92 },
        { at: 1, score: 82 },
        { at: 1.5, score: 66 },
        { at: 2.2, score: 48 },
        { at: 3.5, score: 30 },
      ])
      score = score * 0.65 + pegScore * 0.35
      bits.push(
        `PEG ${peg.toFixed(1)}（增速取${expected ? expected.label : '最新财报利润同比'} ${formatPct(growth, true, 0)}）`,
      )
    }
  }
  if (company.pb != null && company.pb > 0) {
    if (company.pb < 1) score += 6
    else if (company.pb > 20) score -= 12
    else if (company.pb > 10) score -= 8
    bits.push(`市净率 ${company.pb.toFixed(1)} 倍`)
  }
  if (losing) {
    score = Math.min(score, 40)
    bits.push('最新报告期亏损，估值靠盈利恢复的预期支撑，分数封顶 40')
  }
  score = clamp(score)
  const judgement =
    score >= 75
      ? '以盈利衡量，这个价格不算贵。'
      : score >= 55
        ? '估值中性，谈不上便宜。'
        : '价格已经把不少增长提前算进去了。'
  return { ...base, score: Math.round(score), note: `${bits.join('，')}。${judgement}` }
}

function scoreProfit(company: Company): Factor {
  const base = meta('profit')
  const parts: number[] = []
  const bits: string[] = []
  if (company.grossMargin != null) {
    parts.push(
      along(company.grossMargin, [
        { at: 0.1, score: 36 },
        { at: 0.25, score: 55 },
        { at: 0.4, score: 72 },
        { at: 0.55, score: 84 },
        { at: 0.75, score: 93 },
      ]),
    )
    bits.push(`毛利率 ${formatPct(company.grossMargin)}`)
  }
  if (company.netMargin != null) {
    parts.push(
      along(company.netMargin, [
        { at: -0.05, score: 16 },
        { at: 0.02, score: 40 },
        { at: 0.08, score: 58 },
        { at: 0.15, score: 74 },
        { at: 0.25, score: 86 },
        { at: 0.4, score: 94 },
      ]),
    )
    bits.push(`净利率 ${formatPct(company.netMargin)}`)
  }
  if (company.roe != null) {
    parts.push(
      along(Math.min(company.roe, 0.5), [
        { at: 0, score: 32 },
        { at: 0.08, score: 52 },
        { at: 0.15, score: 70 },
        { at: 0.22, score: 82 },
        { at: 0.35, score: 92 },
      ]),
    )
    bits.push(`净资产收益率 ${formatPct(company.roe)}`)
  }
  if (company.roa != null) {
    parts.push(
      along(Math.min(company.roa, 0.3), [
        { at: 0, score: 34 },
        { at: 0.04, score: 55 },
        { at: 0.08, score: 70 },
        { at: 0.15, score: 84 },
        { at: 0.25, score: 92 },
      ]),
    )
    bits.push(`总资产收益率 ${formatPct(company.roa)}`)
  }
  const mean = average(parts)
  if (mean == null) return { ...base, score: null, note: '缺少利润率数据，这项不参与评分。' }
  const scaled =
    company.periodMonths != null && company.periodMonths < 12 && (company.roe != null || company.roa != null)
      ? `收益率按${company.reportName ?? '最新报告'}年化。`
      : ''
  let tail = '盈利能力普通。'
  if (company.roe != null && company.roe > 0.6) {
    tail = '收益率高得不寻常，回购和杠杆会把它抬上去，所以分数到顶后不再加。'
  } else if (mean >= 80) tail = '这门生意本身很能赚钱。'
  else if (mean < 50) tail = '利润率偏薄，或者还在亏损。'
  return { ...base, score: Math.round(clamp(mean)), note: `${bits.join('，')}。${scaled}${tail}` }
}

function scoreGrowth(company: Company): Factor {
  const base = meta('growth')
  const curve: Point[] = [
    { at: -0.25, score: 12 },
    { at: -0.05, score: 28 },
    { at: 0, score: 40 },
    { at: 0.08, score: 60 },
    { at: 0.15, score: 74 },
    { at: 0.25, score: 86 },
    { at: 0.4, score: 94 },
  ]
  const parts: number[] = []
  const bits: string[] = []
  if (company.revenueGrowth != null) {
    parts.push(along(company.revenueGrowth, curve))
    bits.push(`营收同比 ${formatYoY(company.revenueGrowth)}`)
  }
  if (company.profitGrowth != null) {
    parts.push(along(company.profitGrowth, curve))
    bits.push(
      `利润同比 ${formatYoY(company.profitGrowth)}${Math.abs(company.profitGrowth) >= 5 ? '（基数太小，百分比参考意义不大）' : ''}`,
    )
  }
  const mean = average(parts)
  if (mean == null) return { ...base, score: null, note: '没有同比增速，这项不参与评分。' }
  const tail =
    mean >= 74
      ? '增长还在加速或保持得很好。'
      : mean >= 55
        ? '还在增长，但算不上快。'
        : mean >= 38
          ? '增长几乎停了。'
          : '增长在倒退。'
  const period = company.reportName ? `口径是${company.reportName}。` : ''
  return { ...base, score: Math.round(clamp(mean)), note: `${bits.join('，')}。${period}${tail}` }
}

function scoreHealth(company: Company): Factor {
  const base = meta('health')
  if (isFinancial(company)) {
    const debt = company.debtAsset == null ? '' : `资产负债率 ${formatPct(company.debtAsset)}。`
    return {
      ...base,
      score: null,
      note: `${debt}金融企业靠负债经营，资产负债率、流动比率和经营现金流的通用标准对它不适用，这项不参与评分。要看资本充足率、不良率和拨备覆盖率。`,
    }
  }
  const parts: number[] = []
  const bits: string[] = []
  if (company.debtAsset != null) {
    parts.push(
      along(company.debtAsset, [
        { at: 0.15, score: 92 },
        { at: 0.3, score: 80 },
        { at: 0.45, score: 68 },
        { at: 0.6, score: 52 },
        { at: 0.75, score: 36 },
        { at: 0.9, score: 18 },
      ]),
    )
    bits.push(`资产负债率 ${formatPct(company.debtAsset)}`)
  }
  if (company.currentRatio != null) {
    parts.push(
      along(company.currentRatio, [
        { at: 0.6, score: 22 },
        { at: 1, score: 48 },
        { at: 1.5, score: 72 },
        { at: 2.2, score: 86 },
        { at: 3.2, score: 92 },
      ]),
    )
    bits.push(`流动比率 ${company.currentRatio.toFixed(2)}`)
  }
  if (company.operatingCashflow != null && company.profit != null && company.profit !== 0) {
    parts.push(
      company.operatingCashflow <= 0
        ? 26
        : along(company.operatingCashflow / company.profit, [
            { at: 0.3, score: 36 },
            { at: 0.7, score: 62 },
            { at: 1, score: 80 },
            { at: 1.3, score: 90 },
          ]),
    )
    bits.push(company.operatingCashflow > 0 ? '经营现金流为正' : '经营现金流为负')
  } else if (company.operatingCashflow != null) {
    parts.push(company.operatingCashflow > 0 ? 70 : 30)
    bits.push(company.operatingCashflow > 0 ? '经营现金流为正' : '经营现金流为负')
  }
  const mean = average(parts)
  if (mean == null) return { ...base, score: null, note: '缺少负债和现金流数据，这项不参与评分。' }
  let score = mean
  if (
    company.debtAsset != null &&
    company.debtAsset > 0.75 &&
    company.currentRatio != null &&
    company.currentRatio < 1
  ) {
    score = Math.min(score, 36)
  }
  const tail = score >= 75 ? '资产负债表比较从容。' : score >= 55 ? '财务结构中性。' : '负债或现金转换里有压力。'
  return { ...base, score: Math.round(clamp(score)), note: `${bits.join('，')}。${tail}` }
}

function scoreEntry(company: Company): Factor {
  const base = meta('entry')
  const span = priceSpan(company)
  if (!span) return { ...base, score: null, note: '缺少近一年高低点，这项不参与评分。' }
  let score = along(span.pos, [
    { at: 0.08, score: 82 },
    { at: 0.3, score: 74 },
    { at: 0.5, score: 62 },
    { at: 0.72, score: 48 },
    { at: 0.9, score: 34 },
    { at: 1, score: 26 },
  ])
  const where = `现价处在近一年高低点的 ${Math.round(span.pos * 100)}% 分位，低点 ${formatPrice(span.low, company.currency)}，高点 ${formatPrice(span.high, company.currency)}。`
  let extra = ''
  if (span.ma200 != null && span.pos < 0.35 && company.price != null && company.price < span.ma200 * 0.97) {
    score -= 8
    extra = `现价在 200 日均线 ${formatPrice(span.ma200, company.currency)} 下方。跌下来不一定是便宜，也可能是趋势转弱。`
  } else if (span.pos >= 0.85) extra = '已经贴近这一年的高位，追进去的安全垫薄。'
  else if (span.pos <= 0.2) extra = '靠近这一年的低位。是错杀还是基本面变差，得靠前面的财务项一起看。'
  else extra = '位置不极端。'
  return { ...base, score: Math.round(clamp(Math.min(score, 84))), note: `${where}${extra}` }
}

function scoreConsensus(company: Company): Factor {
  const base = meta('consensus')
  const forecast = company.forecast
  if (!forecast) return { ...base, score: null, note: '没有拿到机构一致预期，这项不参与评分。' }
  const parts: number[] = []
  const bits: string[] = []
  const org = forecast.orgCount
  const positive = (forecast.buy ?? 0) + (forecast.overweight ?? 0)
  if (org != null && org > 0 && (forecast.buy != null || forecast.overweight != null)) {
    parts.push(
      along(positive / org, [
        { at: 0.2, score: 24 },
        { at: 0.45, score: 46 },
        { at: 0.65, score: 64 },
        { at: 0.8, score: 78 },
        { at: 0.95, score: 90 },
      ]),
    )
    const detail = [
      forecast.buy ? `${Math.round(forecast.buy)} 家买入` : '',
      forecast.overweight ? `${Math.round(forecast.overweight)} 家增持` : '',
      forecast.neutral ? `${Math.round(forecast.neutral)} 家中性` : '',
      forecast.reduce ? `${Math.round(forecast.reduce)} 家减持` : '',
      forecast.sell ? `${Math.round(forecast.sell)} 家卖出` : '',
    ].filter(Boolean)
    bits.push(`${Math.round(org)} 家机构里，${detail.join('、') || '评级明细不全'}`)
  }
  if (
    company.price != null &&
    company.price > 0 &&
    forecast.targetLow != null &&
    forecast.targetHigh != null &&
    forecast.targetHigh >= forecast.targetLow
  ) {
    const mid = forecast.targetMean ?? (forecast.targetLow + forecast.targetHigh) / 2
    const upside = mid / company.price - 1
    parts.push(
      along(upside, [
        { at: -0.2, score: 18 },
        { at: -0.05, score: 36 },
        { at: 0.05, score: 52 },
        { at: 0.15, score: 68 },
        { at: 0.28, score: 82 },
        { at: 0.45, score: 92 },
      ]),
    )
    bits.push(
      `目标价区间 ${formatPrice(forecast.targetLow, company.currency)} 到 ${formatPrice(forecast.targetHigh, company.currency)}，${forecast.targetMean != null ? '均值' : '中值'}较现价 ${formatPct(upside, true, 0)}`,
    )
  }
  const mean = average(parts)
  if (mean == null) return { ...base, score: null, note: '一致预期缺少评级和目标价，这项不参与评分。' }
  const caution = org != null && org < 5 ? '覆盖机构较少，只作参考。' : ''
  return { ...base, score: Math.round(clamp(mean)), note: `${bits.join('。')}。${caution}` }
}

export function verdictOf(score: number): { label: string; tone: ScoreTone } {
  if (score >= 78) return { label: '值得买', tone: 'good' }
  if (score >= 66) return { label: '可以买', tone: 'good' }
  if (score >= 52) return { label: '先观望', tone: 'mid' }
  if (score >= 38) return { label: '偏谨慎', tone: 'bad' }
  return { label: '先别买', tone: 'bad' }
}

export function scoreCompany(company: Company): ScoreResult {
  const factors = [
    scoreValuation(company),
    scoreProfit(company),
    scoreGrowth(company),
    scoreHealth(company),
    scoreEntry(company),
    scoreConsensus(company),
  ]
  const active = factors.filter((factor): factor is Factor & { score: number } => factor.score != null)
  if (active.length < 3) {
    return {
      score: null,
      verdict: '暂不评分',
      tone: 'mid',
      lead: '能核实的项目不足三项，这次不给买入评分。',
      factors,
    }
  }
  const weight = active.reduce((sum, factor) => sum + factor.weight, 0)
  const score = Math.round(active.reduce((sum, factor) => sum + factor.score * factor.weight, 0) / weight)
  const band = verdictOf(score)
  const best = active.reduce((left, right) => (left.score >= right.score ? left : right))
  const worst = active.reduce((left, right) => (left.score <= right.score ? left : right))
  const lead =
    best.score - worst.score < 8
      ? '这几项分数比较接近，没有单边特别强或特别弱的地方。'
      : `比较有支撑的是${best.name}（${best.score} 分），主要短板是${worst.name}（${worst.score} 分）。`
  return { score, verdict: band.label, tone: band.tone, lead, factors }
}

export function effectiveWeight(factors: Factor[], id: string): number {
  const active = factors.filter((factor) => factor.score != null)
  const sum = active.reduce((total, factor) => total + factor.weight, 0)
  const factor = factors.find((item) => item.id === id)
  if (!factor || factor.score == null || sum === 0) return 0
  return factor.weight / sum
}
