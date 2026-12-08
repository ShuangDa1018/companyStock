import type { Company } from '../../shared/types'
import { formatPct, formatYoY } from './format'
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
  return note
    .split('。')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(1)
    .filter((item) => !/^(口径是|收益率按)/.test(item) && !(skip && skip.test(item)))
    .map((item) => `${item}。`)
    .join('')
}

function risksOf(company: Company): string[] {
  const risks: string[] = []
  const span = priceSpan(company)
  const financial = isFinancial(company)
  if (company.pe != null && company.pe > 40) {
    risks.push(`市盈率 ${company.pe.toFixed(1)} 倍，估值已经不便宜。增长一旦放缓，价格会先反映。`)
  }
  if (company.revenueGrowth != null && company.revenueGrowth < 0) {
    risks.push(`营收同比 ${formatYoY(company.revenueGrowth)}，规模在收缩。`)
  }
  if (company.profitGrowth != null && company.profitGrowth < -0.05) {
    risks.push(`利润同比 ${formatYoY(company.profitGrowth)}，盈利在下滑。`)
  }
  if ((company.netMargin != null && company.netMargin < 0) || (company.profit != null && company.profit < 0)) {
    risks.push('最新报告期仍然亏损。')
  }
  if (!financial && company.debtAsset != null && company.debtAsset > 0.7) {
    risks.push(`资产负债率 ${formatPct(company.debtAsset)}，杠杆偏高。`)
  }
  if (!financial && company.currentRatio != null && company.currentRatio < 1) {
    risks.push(`流动比率 ${company.currentRatio.toFixed(2)}，短期偿债余量偏紧。`)
  }
  // 金融企业的经营现金流含存贷款变动，和利润不可比，不做这两条检查
  const cashflow = financial ? null : company.operatingCashflow
  if (cashflow != null && cashflow < 0) {
    risks.push('经营现金流为负，账面利润没有同步变成现金。')
  } else if (cashflow != null && company.profit != null && company.profit > 0 && cashflow < company.profit * 0.4) {
    risks.push('经营现金流盖不住利润，盈利质量需要再看附注。')
  }
  if (span && span.pos > 0.9) risks.push('价格贴近近一年高点，追高的安全垫很薄。')
  if (company.roe != null && company.roe > 0.8 && company.debtAsset != null && company.debtAsset > 0.6) {
    risks.push('极高的净资产收益率和偏高的负债放在一起，有一部分是财务结构造成的，不完全是主业突然更赚钱。')
  }
  const top = company.mix?.product?.items[0]
  if (top && top.name !== '其他' && top.ratio >= 0.8 && (company.mix?.product?.items.length ?? 0) > 1) {
    risks.push(
      `${formatPct(top.ratio, false, 0)}的营收来自「${top.name}」，收入高度依赖单一业务，这块一旦走弱，整体跟着走弱。`,
    )
  }
  const abroad = company.mix?.region?.items.find((item) => /海外|境外|国外|国际|美国|欧洲/.test(item.name))
  if (company.kind === 'A' && abroad && abroad.ratio >= 0.4) {
    risks.push(`${formatPct(abroad.ratio, false, 0)}的营收来自「${abroad.name}」，汇率和贸易政策会直接影响业绩。`)
  }
  if (!risks.length) {
    risks.push('从这几项公开指标里，没有看到单项特别刺眼的红旗。竞争、渠道和行业政策这些规则覆盖不到，仍要单独看。')
  }
  return risks
}

export function buildStory(company: Company, score: ScoreResult): Story {
  const growth = [detail(score, 'profit'), detail(score, 'growth')].join('')
  return {
    risks: risksOf(company),
    sections: [
      { id: 'business', index: '01', title: '生意', paragraphs: [] },
      { id: 'peers', index: '02', title: '对手与位置', paragraphs: [] },
      { id: 'price', index: '03', title: '价格', paragraphs: [detail(score, 'entry')].filter(Boolean) },
      { id: 'valuation', index: '04', title: '估值', paragraphs: [detail(score, 'valuation')].filter(Boolean) },
      { id: 'profit', index: '05', title: '盈利与成长', paragraphs: [growth].filter(Boolean) },
      { id: 'health', index: '06', title: '财务健康', paragraphs: [detail(score, 'health')].filter(Boolean) },
      // 评级和目标价已经画成图，文字只留“覆盖机构少”这类提醒；没有预期时整段不渲染
      {
        id: 'consensus',
        index: '07',
        title: '卖方预期',
        paragraphs: company.forecast ? [detail(score, 'consensus', /^目标价区间/)].filter(Boolean) : [],
      },
    ],
  }
}
