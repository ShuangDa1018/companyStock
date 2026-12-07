import type { Company } from '../../shared/types'
import { currencyName, formatMoney, formatPct, formatPeople, formatPrice } from './format'
import { priceSpan, type ScoreResult } from './score'

export type StorySection = {
  id: string
  index: string
  title: string
  paragraphs: string[]
}

export type Story = {
  thesis: string
  sections: StorySection[]
  risks: string[]
}

function note(score: ScoreResult, id: string): string {
  return score.factors.find((factor) => factor.id === id)?.note ?? ''
}

function risksOf(company: Company): string[] {
  const risks: string[] = []
  const span = priceSpan(company)
  if (company.pe != null && company.pe > 40) {
    risks.push(`市盈率 ${company.pe.toFixed(1)} 倍，估值已经不便宜。增长一旦放缓，价格会先反映。`)
  }
  if (company.revenueGrowth != null && company.revenueGrowth < 0) {
    risks.push(`营收同比 ${formatPct(company.revenueGrowth, true)}，规模在收缩。`)
  }
  if (company.profitGrowth != null && company.profitGrowth < -0.05) {
    risks.push(`利润同比 ${formatPct(company.profitGrowth, true)}，盈利在下滑。`)
  }
  if ((company.netMargin != null && company.netMargin < 0) || (company.profit != null && company.profit < 0)) {
    risks.push('最新报告期仍然亏损。')
  }
  if (company.debtAsset != null && company.debtAsset > 0.7) {
    risks.push(`资产负债率 ${formatPct(company.debtAsset)}，杠杆偏高。`)
  }
  if (company.currentRatio != null && company.currentRatio < 1) {
    risks.push(`流动比率 ${company.currentRatio.toFixed(2)}，短期偿债余量偏紧。`)
  }
  if (company.operatingCashflow != null && company.operatingCashflow < 0) {
    risks.push('经营现金流为负，账面利润没有同步变成现金。')
  } else if (
    company.operatingCashflow != null &&
    company.profit != null &&
    company.profit > 0 &&
    company.operatingCashflow < company.profit * 0.4
  ) {
    risks.push('经营现金流盖不住利润，盈利质量需要再看附注。')
  }
  if (span && span.pos > 0.9) risks.push('价格贴近近一年高点，追高的安全垫很薄。')
  if (company.roe != null && company.roe > 0.8 && company.debtAsset != null && company.debtAsset > 0.6) {
    risks.push('极高的净资产收益率和偏高的负债放在一起，有一部分是财务结构造成的，不完全是主业突然更赚钱。')
  }
  if (!risks.length) {
    risks.push('从这几项公开指标里，没有看到单项特别刺眼的红旗。竞争、渠道和行业政策这些规则覆盖不到，仍要单独看。')
  }
  return risks
}

function business(company: Company): string[] {
  const who =
    company.fullName && company.fullName !== company.name ? `${company.name}（${company.fullName}）` : company.name
  const sentences = [`${who}在${company.exchange}交易，代码 ${company.code}。`]
  if (company.industry) sentences.push(`所处行业是${company.industry}。`)
  if (company.region) sentences.push(`公司位于${company.region}。`)
  if (company.employees) sentences.push(`员工大约 ${formatPeople(company.employees)}。`)
  if (company.chairman) sentences.push(`董事长是 ${company.chairman}。`)
  if (company.founded) sentences.push(`成立于 ${company.founded}。`)
  const paragraphs = [sentences.join('')]
  if (company.profile) paragraphs.push(company.profile)
  if (company.business) paragraphs.push(`经营范围：${company.business}`)
  return paragraphs
}

export function buildStory(company: Company, score: ScoreResult): Story {
  const price = formatPrice(company.price, company.currency)
  const thesis =
    score.score == null
      ? `${company.name}现价 ${price}。公开财务数据不完整，这次只整理能核实的部分，不给买入评分。`
      : `${company.name}现价 ${price}。买入评分 ${score.score}，结论是「${score.verdict}」。${score.lead}`

  const change =
    company.changePercent == null
      ? ''
      : `相对前收 ${formatPct(company.changePercent, true)}。`
  const cap = company.marketCap == null ? '' : `总市值 ${formatMoney(company.marketCap, company.currency)}。`
  const currencyNote =
    company.reportCurrency && company.reportCurrency !== company.currency
      ? `股价币种是${currencyName(company.currency)}，财务报表币种是${currencyName(company.reportCurrency)}。`
      : ''
  const report = company.reportName ? `下面的同比和利润率来自${company.reportName}。` : ''

  return {
    thesis,
    risks: risksOf(company),
    sections: [
      { id: 'business', index: '01', title: '生意', paragraphs: business(company) },
      {
        id: 'price',
        index: '02',
        title: '价格',
        paragraphs: [`${cap}${change}${note(score, 'entry')}`.replace(/^。/, '') || '走势见图。'],
      },
      {
        id: 'valuation',
        index: '03',
        title: '估值',
        paragraphs: [note(score, 'valuation'), '评分锚在当前盈利和公开预期上，不是对明年股价的预测。'].filter(Boolean),
      },
      {
        id: 'profit',
        index: '04',
        title: '盈利与成长',
        paragraphs: [`${report}${currencyNote}`, note(score, 'profit'), note(score, 'growth')].filter(Boolean),
      },
      { id: 'health', index: '05', title: '财务健康', paragraphs: [note(score, 'health')].filter(Boolean) },
      { id: 'consensus', index: '06', title: '卖方预期', paragraphs: [note(score, 'consensus')].filter(Boolean) },
    ],
  }
}
