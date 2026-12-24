import type { ThemeAnalysis } from './themeAnalysis'
import { type Text } from './stocks'

/**
 * GICS 行业（第三级，6 位代码，共 74 个）的 AI 分析，写法和投资主题完全一样（见 themeAnalysis.ts）：
 * 结论、固定 4 列产业链（上游 / 核心环节 / 下游与渠道 / 需求方）、投资逻辑、驱动、风险、跟踪指标。
 * 另外每个行业有：
 *   style  行业属性 —— cyclical 强周期（跟着商品价格、资本开支或经济周期大起大落）/ growth 成长（靠渗透率和新需求）/
 *          defensive 防御（需求稳定，和经济关系小）/ rate 利率敏感（估值或利润主要受利率影响）
 *   driver 一句话：这个行业的利润主要由什么决定
 * 产业链节点可以用 gics: '<6 位行业代码>' 指向另一个行业，或 theme: '<主题 id>' 指向投资主题。
 * 子行业（8 位）页面显示所属行业的分析。由 Claude 整理，随代码发布，不在运行时调用模型。
 */

export type IndustryStyle = 'cyclical' | 'growth' | 'defensive' | 'rate'

export type IndustryAnalysis = ThemeAnalysis & {
  style: IndustryStyle
  driver: Text
}

export const STYLE_LABEL: Record<IndustryStyle, Text> = {
  cyclical: { zh: '强周期', en: 'Cyclical' },
  growth: { zh: '成长', en: 'Growth' },
  defensive: { zh: '防御', en: 'Defensive' },
  rate: { zh: '利率敏感', en: 'Rate-sensitive' },
}

import { RESOURCES_UTILITIES_ANALYSIS } from './gicsAnalyses/resourcesUtilities'
import { CAPITAL_GOODS_ANALYSIS } from './gicsAnalyses/capitalGoods'
import { SERVICES_TRANSPORT_ANALYSIS } from './gicsAnalyses/servicesTransport'
import { DISCRETIONARY_ANALYSIS } from './gicsAnalyses/discretionary'
import { STAPLES_HEALTH_ANALYSIS } from './gicsAnalyses/staplesHealth'
import { FINANCIALS_ANALYSIS } from './gicsAnalyses/financials'
import { REAL_ESTATE_ANALYSIS } from './gicsAnalyses/realEstate'
import { TECH_COMM_ANALYSIS } from './gicsAnalyses/techComm'

/** 按 6 位行业代码取 */
export const GICS_ANALYSIS: Record<string, IndustryAnalysis> = {
  ...RESOURCES_UTILITIES_ANALYSIS,
  ...CAPITAL_GOODS_ANALYSIS,
  ...SERVICES_TRANSPORT_ANALYSIS,
  ...DISCRETIONARY_ANALYSIS,
  ...STAPLES_HEALTH_ANALYSIS,
  ...FINANCIALS_ANALYSIS,
  ...REAL_ESTATE_ANALYSIS,
  ...TECH_COMM_ANALYSIS,
}
