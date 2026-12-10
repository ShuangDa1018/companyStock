import type { Company } from '../../shared/types'
import { formatPct, formatPrice, formatYoY, reportNameText } from './format'
import { isEn, t } from './i18n'

/**
 * 六项评分。名称、问题、说明写成 getter：模块加载时还不知道语言，用到时才按当前语言取。
 */
export const FACTORS = [
  {
    id: 'valuation',
    weight: 0.22,
    get name() {
      return t('score.valuation')
    },
    get question() {
      return t('score.priceExpensiveWhatBusiness')
    },
    get how() {
      return t('score.usesTrailingPE')
    },
  },
  {
    id: 'profit',
    weight: 0.2,
    get name() {
      return t('score.profitability')
    },
    get question() {
      return t('score.doesBusinessMakeGood')
    },
    get how() {
      return t('score.looksAtGrossMargin')
    },
  },
  {
    id: 'growth',
    weight: 0.18,
    get name() {
      return t('score.growth')
    },
    get question() {
      return t('score.revenueProfitStillGrowing')
    },
    get how() {
      return t('score.usesRevenueProfitGrowth')
    },
  },
  {
    id: 'health',
    weight: 0.16,
    get name() {
      return t('score.balanceSheet')
    },
    get question() {
      return t('score.canBalanceSheetTake')
    },
    get how() {
      return t('score.looksAtDebtAssets')
    },
  },
  {
    id: 'entry',
    weight: 0.12,
    get name() {
      return t('score.entryPoint')
    },
    get question() {
      return t('score.wouldBuyingNowMean')
    },
    get how() {
      return t('score.looksAtWherePrice')
    },
  },
  {
    id: 'consensus',
    weight: 0.12,
    get name() {
      return t('score.analystView')
    },
    get question() {
      return t('score.whatDoAnalystsPrice')
    },
    get how() {
      return t('score.looksAtShareBuy')
    },
  },
] as const

type Band = { readonly label: string; readonly range: string; readonly text: string }

function band(range: string, label: () => string, text: () => string): Band {
  return {
    range,
    get label() {
      return label()
    },
    get text() {
      return text()
    },
  }
}

export const VERDICT_BANDS: Band[] = [
  band(
    '78–100',
    () => t('score.buy'),
    () =>
      t('score.noObviousWeaknessBusiness'),
  ),
  band(
    '66–77',
    () => t('score.accumulate'),
    () =>
      t('score.makesSenseOverallBut'),
  ),
  band(
    '52–65',
    () => t('score.hold'),
    () =>
      t('score.mixGoodBadBetter'),
  ),
  band(
    '38–51',
    () => t('score.cautious'),
    () => t('score.valuationGrowthOrFinances'),
  ),
  band(
    '0–37',
    () => t('score.avoid'),
    () =>
      t('score.severalMeasuresWeakAt'),
  ),
]

/** 把几段短语连成一句：中文用逗号和句号，英文用逗号和句点，首字母大写 */
function sentence(bits: string[]): string {
  if (!bits.length) return ''
  if (!isEn()) return `${bits.join('，')}。`
  const text = bits.join(', ')
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}. `
}

/** 句末：中文“。”，英文“. ” */
/** 一句话收尾：中文加句号，英文加点和空格 */
function end(text: string): string {
  return isEn() ? `${text}. ` : `${text}。`
}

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

/**
 * 各项打分曲线。A 股 / 港股和美股的指标分布不一样（美股毛利率、负债率、
 * 市盈率整体更高），所以按市场各用一套；口径和打分方式完全相同，只是分档不同。
 */
type Curves = {
  pe: Point[]
  peg: Point[]
  grossMargin: Point[]
  netMargin: Point[]
  roe: Point[]
  roa: Point[]
  growth: Point[]
  debtAsset: Point[]
  currentRatio: Point[]
  cashConversion: Point[]
  /** 负债率高于 debt 且流动比率低于 current 时，财务分封顶 36 */
  distress: { debt: number; current: number }
}

const CN_CURVES: Curves = {
  pe: [
    { at: 8, score: 92 },
    { at: 14, score: 82 },
    { at: 20, score: 70 },
    { at: 28, score: 56 },
    { at: 40, score: 38 },
    { at: 60, score: 22 },
    { at: 90, score: 12 },
  ],
  peg: [
    { at: 0.6, score: 92 },
    { at: 1, score: 82 },
    { at: 1.5, score: 66 },
    { at: 2.2, score: 48 },
    { at: 3.5, score: 30 },
  ],
  grossMargin: [
    { at: 0.1, score: 36 },
    { at: 0.25, score: 55 },
    { at: 0.4, score: 72 },
    { at: 0.55, score: 84 },
    { at: 0.75, score: 93 },
  ],
  netMargin: [
    { at: -0.05, score: 16 },
    { at: 0.02, score: 40 },
    { at: 0.08, score: 58 },
    { at: 0.15, score: 74 },
    { at: 0.25, score: 86 },
    { at: 0.4, score: 94 },
  ],
  roe: [
    { at: 0, score: 32 },
    { at: 0.08, score: 52 },
    { at: 0.15, score: 70 },
    { at: 0.22, score: 82 },
    { at: 0.35, score: 92 },
  ],
  roa: [
    { at: 0, score: 34 },
    { at: 0.04, score: 55 },
    { at: 0.08, score: 70 },
    { at: 0.15, score: 84 },
    { at: 0.25, score: 92 },
  ],
  growth: [
    { at: -0.25, score: 12 },
    { at: -0.05, score: 28 },
    { at: 0, score: 40 },
    { at: 0.08, score: 60 },
    { at: 0.15, score: 74 },
    { at: 0.25, score: 86 },
    { at: 0.4, score: 94 },
  ],
  debtAsset: [
    { at: 0.15, score: 92 },
    { at: 0.3, score: 80 },
    { at: 0.45, score: 68 },
    { at: 0.6, score: 52 },
    { at: 0.75, score: 36 },
    { at: 0.9, score: 18 },
  ],
  currentRatio: [
    { at: 0.6, score: 22 },
    { at: 1, score: 48 },
    { at: 1.5, score: 72 },
    { at: 2.2, score: 86 },
    { at: 3.2, score: 92 },
  ],
  cashConversion: [
    { at: 0.3, score: 36 },
    { at: 0.7, score: 62 },
    { at: 1, score: 80 },
    { at: 1.3, score: 90 },
  ],
  distress: { debt: 0.75, current: 1 },
}

/**
 * 美股：估值、增长、买点、预期沿用同一套绝对标准（市盈率多少倍、增速多少，跨市场含义一样）。
 * 盈利和财务按美股自己的分布重定分档：2026-12 抽样美股市值前 300 家（非金融 236 家），
 * 让第 10 / 25 / 50 / 75 / 90 百分位大致落在 32 / 46 / 60 / 74 / 86 分。
 * 原因是美股毛利率、收益率整体更高，又普遍靠回购把负债率推高、流动比率压低，
 * 直接套 A 股分档会让盈利项普遍偏高、财务项普遍偏低。
 */
const US_CURVES: Curves = {
  ...CN_CURVES,
  grossMargin: [
    { at: 0.05, score: 18 },
    { at: 0.2, score: 32 },
    { at: 0.36, score: 46 },
    { at: 0.55, score: 60 },
    { at: 0.74, score: 74 },
    { at: 0.89, score: 86 },
  ],
  netMargin: [
    { at: -0.05, score: 14 },
    { at: 0.047, score: 32 },
    { at: 0.1, score: 46 },
    { at: 0.158, score: 60 },
    { at: 0.257, score: 74 },
    { at: 0.383, score: 86 },
    { at: 0.5, score: 92 },
  ],
  roe: [
    { at: -0.1, score: 16 },
    { at: 0.015, score: 32 },
    { at: 0.134, score: 46 },
    { at: 0.218, score: 60 },
    { at: 0.35, score: 74 },
    { at: 0.5, score: 86 },
  ],
  roa: [
    { at: -0.05, score: 16 },
    { at: 0.033, score: 32 },
    { at: 0.057, score: 46 },
    { at: 0.096, score: 60 },
    { at: 0.159, score: 74 },
    { at: 0.247, score: 86 },
    { at: 0.3, score: 90 },
  ],
  debtAsset: [
    { at: 0.2, score: 92 },
    { at: 0.33, score: 86 },
    { at: 0.47, score: 74 },
    { at: 0.62, score: 60 },
    { at: 0.73, score: 46 },
    { at: 0.88, score: 32 },
    { at: 0.97, score: 18 },
  ],
  currentRatio: [
    { at: 0.5, score: 18 },
    { at: 0.74, score: 32 },
    { at: 0.9, score: 46 },
    { at: 1.26, score: 60 },
    { at: 1.86, score: 74 },
    { at: 3.3, score: 86 },
  ],
  distress: { debt: 0.88, current: 0.8 },
}

function curvesOf(company: Company): Curves {
  return company.kind === 'US' ? US_CURVES : CN_CURVES
}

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
      const frac = (value - left.at) / (right.at - left.at)
      return left.score + (right.score - left.score) * frac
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
  return {
    growth: next.eps / base.eps - 1,
    label: t('score.expectedEpsGrowth', { year: base.year, year2: next.year }),
  }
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
  const curves = curvesOf(company)
  const peScore = (pe: number) => along(pe, curves.pe)
  const trailing = company.pe != null && company.pe > 0 ? company.pe : null
  const forward = forwardPe(company)
  const losing =
    (company.netMargin != null && company.netMargin < 0) ||
    (company.profit != null && company.profit < 0) ||
    (company.pe != null && company.pe < 0)
  if (trailing == null && forward == null) {
    if (losing) {
      return {
        ...base,
        score: 24,
        note: t('score.latestReportStillShows'),
      }
    }
    return {
      ...base,
      score: null,
      note: t('score.noUsablePE'),
    }
  }
  const anchor = trailing ?? forward?.pe ?? 0
  let score = peScore(anchor)
  if (trailing != null && forward != null) score = peScore(trailing) * 0.55 + peScore(forward.pe) * 0.45
  const bits: string[] = []
  if (trailing != null) bits.push(t('score.pEX', { value: trailing.toFixed(1) }))
  if (forward != null)
    bits.push(
      t('score.xConsensusEarnings', { year: forward.year, value: forward.pe.toFixed(1) }),
    )
  const expected = forwardGrowth(company)
  const growth = expected ? expected.growth : company.profitGrowth == null ? null : Math.min(company.profitGrowth, 0.5)
  const pegPe = expected && forward ? forward.pe : anchor
  // 最新报告期亏损时，估值只靠预期撑着：不给 PEG 加分
  if (!losing && growth != null && growth >= 0.08) {
    const peg = pegPe / (growth * 100)
    if (peg > 0 && peg < 6) {
      const pegScore = along(peg, curves.peg)
      score = score * 0.65 + pegScore * 0.35
      bits.push(
        t('score.pegUsing', {
          peg: peg.toFixed(1),
          label: expected ? expected.label : t('score.latestProfitGrowth'),
          growth: formatPct(growth, true, 0),
        }),
      )
    }
  }
  if (company.pb != null && company.pb > 0) {
    if (company.pb < 1) score += 6
    else if (company.pb > 20) score -= 12
    else if (company.pb > 10) score -= 8
    bits.push(t('score.pBX', { value: company.pb.toFixed(1) }))
  }
  if (losing) {
    score = Math.min(score, 40)
    bits.push(
      t('score.latestPeriodLossMaking'),
    )
  }
  score = clamp(score)
  const judgement =
    score >= 75
      ? end(t('score.measuredByEarningsPrice'))
      : score >= 55
        ? end(t('score.valuationNeutralNotCheap'))
        : end(t('score.priceAlreadyBakesGood'))
  return { ...base, score: Math.round(score), note: `${sentence(bits)}${judgement}`.trim() }
}

function scoreProfit(company: Company): Factor {
  const base = meta('profit')
  const curves = curvesOf(company)
  const parts: number[] = []
  const bits: string[] = []
  if (company.grossMargin != null) {
    parts.push(along(company.grossMargin, curves.grossMargin))
    bits.push(t('score.grossMargin', { grossMargin: formatPct(company.grossMargin) }))
  }
  if (company.netMargin != null) {
    parts.push(along(company.netMargin, curves.netMargin))
    bits.push(t('score.netMargin', { netMargin: formatPct(company.netMargin) }))
  }
  if (company.roe != null) {
    parts.push(along(Math.min(company.roe, 0.5), curves.roe))
    bits.push(t('score.roe', { roe: formatPct(company.roe) }))
  }
  // 银行、保险靠高杠杆经营，总资产收益率 1% 左右就算正常，不能和实业公司放在同一把尺子上
  const financial = isFinancial(company)
  if (company.roa != null && !financial) {
    parts.push(along(Math.min(company.roa, 0.3), curves.roa))
    bits.push(t('score.roa', { roa: formatPct(company.roa) }))
  }
  const mean = average(parts)
  if (mean == null)
    return {
      ...base,
      score: null,
      note: t('score.noMarginDataSo'),
    }
  const scaled =
    company.periodMonths != null && company.periodMonths < 12 && (company.roe != null || company.roa != null)
      ? end(
          t('score.returnsAnnualized', {
            reportName: reportNameText(company.reportName) ?? t('score.latestReport'),
          }),
        )
      : ''
  let tail = end(t('score.profitabilityAverage'))
  if (company.roe != null && company.roe > 0.6) {
    tail = end(t('score.returnsUnusuallyHighBuybacks'))
  } else if (mean >= 80) tail = end(t('score.businessItselfHighlyProfitable'))
  else if (mean < 50) tail = end(t('score.marginsThinOrCompany'))
  return { ...base, score: Math.round(clamp(mean)), note: `${sentence(bits)}${scaled}${tail}`.trim() }
}

function scoreGrowth(company: Company): Factor {
  const base = meta('growth')
  const curve = curvesOf(company).growth
  const parts: number[] = []
  const bits: string[] = []
  if (company.revenueGrowth != null) {
    parts.push(along(company.revenueGrowth, curve))
    bits.push(t('score.revenueYoy', { revenueGrowth: formatYoY(company.revenueGrowth) }))
  }
  if (company.profitGrowth != null) {
    parts.push(along(company.profitGrowth, curve))
    bits.push(
      t('score.profitYoy', {
        profitGrowth: formatYoY(company.profitGrowth),
        note: Math.abs(company.profitGrowth) >= 5 ? t('score.tinyBaseNote') : '',
      }),
    )
  }
  const mean = average(parts)
  if (mean == null)
    return {
      ...base,
      score: null,
      note: t('score.noYearOverYear'),
    }
  const tail =
    mean >= 74
      ? end(t('score.growthAcceleratingOrHolding'))
      : mean >= 55
        ? end(t('score.stillGrowingButNot'))
        : mean >= 38
          ? end(t('score.growthHasNearlyStalled'))
          : end(t('score.businessShrinking'))
  const period = company.reportName
    ? end(t('score.reportPeriod', { reportName: reportNameText(company.reportName) ?? company.reportName }))
    : ''
  return { ...base, score: Math.round(clamp(mean)), note: `${sentence(bits)}${period}${tail}`.trim() }
}

function scoreHealth(company: Company): Factor {
  const base = meta('health')
  if (isFinancial(company)) {
    const debt =
      company.debtAsset == null
        ? ''
        : end(t('score.debtAssetsSentence', { debtAsset: formatPct(company.debtAsset) }))
    return {
      ...base,
      score: null,
      note: `${debt}${t('score.financialFirmsRunBorrowed')}`,
    }
  }
  const curves = curvesOf(company)
  const parts: number[] = []
  const bits: string[] = []
  if (company.debtAsset != null) {
    parts.push(along(company.debtAsset, curves.debtAsset))
    bits.push(t('score.debtAssets', { debtAsset: formatPct(company.debtAsset) }))
  }
  if (company.currentRatio != null) {
    parts.push(along(company.currentRatio, curves.currentRatio))
    bits.push(t('score.currentRatio', { value: company.currentRatio.toFixed(2) }))
  }
  if (company.operatingCashflow != null && company.profit != null && company.profit !== 0) {
    parts.push(
      company.operatingCashflow <= 0 ? 26 : along(company.operatingCashflow / company.profit, curves.cashConversion),
    )
    bits.push(
      company.operatingCashflow > 0
        ? t('score.positiveOperatingCashFlow')
        : t('score.negativeOperatingCashFlow'),
    )
  } else if (company.operatingCashflow != null) {
    parts.push(company.operatingCashflow > 0 ? 70 : 30)
    bits.push(
      company.operatingCashflow > 0
        ? t('score.positiveOperatingCashFlow')
        : t('score.negativeOperatingCashFlow'),
    )
  }
  const mean = average(parts)
  if (mean == null)
    return {
      ...base,
      score: null,
      note: t('score.noDebtOrCash'),
    }
  let score = mean
  if (
    company.debtAsset != null &&
    company.debtAsset > curves.distress.debt &&
    company.currentRatio != null &&
    company.currentRatio < curves.distress.current
  ) {
    score = Math.min(score, 36)
  }
  const tail =
    score >= 75
      ? end(t('score.balanceSheetComfortable'))
      : score >= 55
        ? end(t('score.financialStructureNeutral'))
        : end(t('score.balanceSheetStrain'))
  return { ...base, score: Math.round(clamp(score)), note: `${sentence(bits)}${tail}`.trim() }
}

function scoreEntry(company: Company): Factor {
  const base = meta('entry')
  const span = priceSpan(company)
  if (!span)
    return {
      ...base,
      score: null,
      note: t('score.no52WeekRange'),
    }
  let score = along(span.pos, [
    { at: 0.08, score: 82 },
    { at: 0.3, score: 74 },
    { at: 0.5, score: 62 },
    { at: 0.72, score: 48 },
    { at: 0.9, score: 34 },
    { at: 1, score: 26 },
  ])
  const where = end(
    t('score.rangePosition', {
      pos: Math.round(span.pos * 100),
      low: formatPrice(span.low, company.currency),
      high: formatPrice(span.high, company.currency),
    }),
  )
  let extra = ''
  if (span.ma200 != null && span.pos < 0.35 && company.price != null && company.price < span.ma200 * 0.97) {
    score -= 8
    extra = t('score.priceBelow200Day', { ma200: formatPrice(span.ma200, company.currency) })
  } else if (span.pos >= 0.85)
    extra = t('score.near52WeekHigh')
  else if (span.pos <= 0.2)
    extra = t('score.near52WeekLow')
  else extra = t('score.positionNotExtreme')
  return { ...base, score: Math.round(clamp(Math.min(score, 84))), note: `${where}${extra}`.trim() }
}

function scoreConsensus(company: Company): Factor {
  const base = meta('consensus')
  const forecast = company.forecast
  if (!forecast)
    return {
      ...base,
      score: null,
      note: t('score.noAnalystConsensusAvailable'),
    }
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
      forecast.buy ? t('score.buy2', { buy: Math.round(forecast.buy) }) : '',
      forecast.overweight
        ? t('score.overweight', { overweight: Math.round(forecast.overweight) })
        : '',
      forecast.neutral ? t('score.hold2', { neutral: Math.round(forecast.neutral) }) : '',
      forecast.reduce ? t('score.underweight', { reduce: Math.round(forecast.reduce) }) : '',
      forecast.sell ? t('score.sell', { sell: Math.round(forecast.sell) }) : '',
    ].filter(Boolean)
    bits.push(
      t('score.analysts', {
        org: Math.round(org),
        detail: detail.join(t('common.enumComma')) || t('score.ratingBreakdownIncomplete'),
      }),
    )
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
      t('score.targetPriceRange', {
        targetLow: formatPrice(forecast.targetLow, company.currency),
        targetHigh: formatPrice(forecast.targetHigh, company.currency),
        basis: forecast.targetMean != null ? t('score.targetMean') : t('score.targetMidpoint'),
        upside: formatPct(upside, true, 0),
      }),
    )
  }
  const mean = average(parts)
  if (mean == null)
    return {
      ...base,
      score: null,
      note: t('score.consensusLacksRatingsPrice'),
    }
  const caution =
    org != null && org < 5 ? end(t('score.fewAnalystsCoverSo')) : ''
  const body = bits.map((bit) => end(bit)).join('')
  return { ...base, score: Math.round(clamp(mean)), note: `${body}${caution}`.trim() }
}

export function verdictOf(score: number): { label: string; tone: ScoreTone } {
  if (score >= 78) return { label: t('score.buy'), tone: 'good' }
  if (score >= 66) return { label: t('score.accumulate'), tone: 'good' }
  if (score >= 52) return { label: t('score.hold'), tone: 'mid' }
  if (score >= 38) return { label: t('score.cautious'), tone: 'bad' }
  return { label: t('score.avoid'), tone: 'bad' }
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
      verdict: t('score.notRated'),
      tone: 'mid',
      lead: t('score.fewerThanThreeItems'),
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
      ? t('score.itemsScoreFairlyClose')
      : t('score.strongestSupportMainWeakness', { name: best.name, score: best.score, name2: worst.name, score2: worst.score })
  return { score, verdict: band.label, tone: band.tone, lead, factors }
}

export function effectiveWeight(factors: Factor[], id: string): number {
  const active = factors.filter((factor) => factor.score != null)
  const sum = active.reduce((total, factor) => total + factor.weight, 0)
  const factor = factors.find((item) => item.id === id)
  if (!factor || factor.score == null || sum === 0) return 0
  return factor.weight / sum
}
