import type { Company } from '../../shared/types'
import { segmentName } from './english'
import { formatPct, formatYoY } from './format'
import { isEn, t } from './i18n'
import { isFinancial, priceSpan, type ScoreResult } from './score'

export type StorySection = {
  id: string
  index: string
  title: string
  paragraphs: string[]
}

export type Story = {
  sections: StorySection[]
  risks: string[]
}

/** 评分项对应页面里的哪一段 */
export const FACTOR_ANCHOR: Record<string, string> = {
  valuation: 'valuation',
  profit: 'profit',
  growth: 'profit',
  health: 'health',
  entry: 'price',
  consensus: 'consensus',
}

/**
 * 评分说明去掉第一句后的部分。第一句是带数字的事实，右侧评分卡和段落下方的指标格已经展示过；
 * 口径类的句子（“口径是…”“收益率按…年化”）也由指标标签说明，这里一并去掉。
 */
function detail(score: ScoreResult, id: string, skip?: RegExp): string {
  const note = score.factors.find((factor) => factor.id === id)?.note ?? ''
  // 英文按“句点 + 空格”断句（数字里的小数点后面不跟空格，不会被切开）
  const en = isEn()
  return note
    .split(en ? /(?<=\.)\s+/ : '。')
    .map((item) => item.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .slice(1)
    .filter((item) => !/^(口径是|收益率按|Figures are for|Returns annualized)/.test(item) && !(skip && skip.test(item)))
    .map((item) => (en ? `${item}.` : `${item}。`))
    .join(en ? ' ' : '')
}

function risksOf(company: Company): string[] {
  const risks: string[] = []
  const span = priceSpan(company)
  const financial = isFinancial(company)
  if (company.pe != null && company.pe > 40) {
    risks.push(
      t('narrative.pEXNo', { value: company.pe.toFixed(1) }),
    )
  }
  if (company.revenueGrowth != null && company.revenueGrowth < 0) {
    risks.push(
      t('narrative.revenueYearOverYear', { revenueGrowth: formatYoY(company.revenueGrowth) }),
    )
  }
  if (company.profitGrowth != null && company.profitGrowth < -0.05) {
    risks.push(
      t('narrative.profitYearOverYear', { profitGrowth: formatYoY(company.profitGrowth) }),
    )
  }
  if ((company.netMargin != null && company.netMargin < 0) || (company.profit != null && company.profit < 0)) {
    risks.push(t('narrative.latestPeriodStillLoss'))
  }
  if (!financial && company.debtAsset != null && company.debtAsset > 0.7) {
    risks.push(
      t('narrative.debtAssetsMeansLeverage', { debtAsset: formatPct(company.debtAsset) }),
    )
  }
  if (!financial && company.currentRatio != null && company.currentRatio < 1) {
    risks.push(
      t('narrative.currentRatioLeavesLittle', { value: company.currentRatio.toFixed(2) }),
    )
  }
  // 金融企业的经营现金流含存贷款变动，和利润不可比，不做这两条检查
  const cashflow = financial ? null : company.operatingCashflow
  if (cashflow != null && cashflow < 0) {
    risks.push(
      t('narrative.operatingCashFlowNegative'),
    )
  } else if (cashflow != null && company.profit != null && company.profit > 0 && cashflow < company.profit * 0.4) {
    risks.push(
      t('narrative.operatingCashFlowFalls'),
    )
  }
  if (span && span.pos > 0.9)
    risks.push(
      t('narrative.priceNear52Week'),
    )
  if (company.roe != null && company.roe > 0.8 && company.debtAsset != null && company.debtAsset > 0.6) {
    risks.push(
      t('narrative.veryHighRoeAlongside'),
    )
  }
  const top = company.mix?.product?.items[0]
  if (top && top.name !== '其他' && top.ratio >= 0.8 && (company.mix?.product?.items.length ?? 0) > 1) {
    risks.push(
      t('narrative.relyOnOneSegment', { ratio: formatPct(top.ratio, false, 0), name: segmentName(top.name) }),
    )
  }
  const abroad = company.mix?.region?.items.find((item) => /海外|境外|国外|国际|美国|欧洲/.test(item.name))
  if (company.kind === 'A' && abroad && abroad.ratio >= 0.4) {
    risks.push(
      t('narrative.overseasRevenue', { ratio: formatPct(abroad.ratio, false, 0), name: segmentName(abroad.name) }),
    )
  }
  if (!risks.length) {
    risks.push(
      t('narrative.noneThesePublicMeasures'),
    )
  }
  return risks
}

export function buildStory(company: Company, score: ScoreResult): Story {
  const growth = [detail(score, 'profit'), detail(score, 'growth')].filter(Boolean).join(isEn() ? ' ' : '')
  return {
    risks: risksOf(company),
    sections: [
      { id: 'business', index: '01', title: t('narrative.business'), paragraphs: [] },
      { id: 'peers', index: '02', title: t('narrative.peersPosition'), paragraphs: [] },
      {
        id: 'price',
        index: '03',
        title: t('narrative.price'),
        paragraphs: [detail(score, 'entry')].filter(Boolean),
      },
      {
        id: 'valuation',
        index: '04',
        title: t('narrative.valuation'),
        paragraphs: [detail(score, 'valuation')].filter(Boolean),
      },
      { id: 'profit', index: '05', title: t('narrative.profitGrowth'), paragraphs: [growth].filter(Boolean) },
      {
        id: 'health',
        index: '06',
        title: t('narrative.financialHealth'),
        paragraphs: [detail(score, 'health')].filter(Boolean),
      },
      // 评级和目标价已经画成图，文字只留“覆盖机构少”这类提醒；没有预期时整段不渲染
      {
        id: 'consensus',
        index: '07',
        title: t('narrative.analystConsensus'),
        paragraphs: company.forecast
          ? [detail(score, 'consensus', /^(目标价区间|Target price range)/)].filter(Boolean)
          : [],
      },
    ],
  }
}
