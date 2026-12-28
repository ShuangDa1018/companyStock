import { type Text } from './stocks'

/**
 * 投资主题的 AI 分析：由 Claude（Claude Code）根据公开信息整理后写进这里，随代码发布，不在运行时调用模型。
 * 只写定性的逻辑、驱动、风险和要跟踪的指标，不写会很快过期的具体数字；
 * 每次整理后更新 updated，页面上会显示“AI 整理 · 日期”。
 *
 * chain 是这个主题的产业链拓扑，所有主题统一成固定 4 列，从左到右：
 *   upstream 上游（原料、设备、底层技术） → core 核心环节（主题本身的公司） →
 *   downstream 下游与渠道（集成、分销、平台） → demand 需求方（最终买单的人）。
 * 每列 1–3 个节点；某列确实没有就留空数组。edges 表示“谁供货给谁 / 谁的需求拉动谁”。
 * 节点可以挂代表公司（stocks，secid）或指向另一个投资主题（theme，主题 id），点击跳过去。
 */

export type ChainNode = {
  id: string
  label: Text
  /** 一句话角色，显示在节点名下面 */
  role?: Text
  /** 名称下方的小字标签（如主题阶段） */
  tag?: Text
  stocks?: string[]
  /** 指向另一个投资主题 */
  theme?: string
  /** 指向一个 GICS 行业（6 位代码） */
  gics?: string
  /** 设了就整张卡是链接（全景图里点主题进详情页），卡内不再放股票和主题链接 */
  to?: string
  /** 悬停显示的详情：具体产品、金额、占比等（公司产业链用） */
  detail?: Text
  /** 详情卡里逐行显示的“标签：数值”（产品、金额、量、份额……） */
  facts?: { label: Text; value: Text }[]
  /** 是否紧缺 */
  supply?: { level: SupplyLevel; note: Text }
  /** 占本公司营收的百分比（公司图里本公司各业务、披露了集中度的客户） */
  revenueShare?: { pct: number; period: Text }
  /** 和本公司这块业务直接竞争的对手代码（同 /api/insight 对手的 code），只在公司图的本公司各业务上有 */
  rivals?: string[]
}

export type SupplyLevel = 'shortage' | 'tight' | 'balanced' | 'surplus'

/** self：这一列是“本公司”（公司页的产业链），列标题用强调色 */
export type ChainLayer = { name: Text; nodes: ChainNode[]; self?: boolean }

export type ChainEdge = { from: string; to: string; label?: Text; detail?: Text }

export type ThemeChain = {
  upstream: ChainNode[]
  core: ChainNode[]
  downstream: ChainNode[]
  demand: ChainNode[]
  edges: ChainEdge[]
}

export const CHAIN_COLUMNS = ['upstream', 'core', 'downstream', 'demand'] as const

export type ThemeAnalysis = {
  /** 整理日期 YYYY-MM-DD */
  updated: string
  /** 一段话结论 */
  summary: Text
  /** 投资逻辑：一环扣一环的几步 */
  logic: Text[]
  chain: ThemeChain
  drivers: Text[]
  risks: Text[]
  /** 要跟踪的指标 */
  watch: Text[]
}

import { AI_INFRA_ANALYSIS } from './themeAnalyses/aiInfra'
import { FINANCE_ENTERTAINMENT_ANALYSIS } from './themeAnalyses/financeEntertainment'
import { POWER_RESOURCES_ANALYSIS } from './themeAnalyses/powerResources'
import { SOFTWARE_PHYSICAL_ANALYSIS } from './themeAnalyses/softwarePhysical'
import { SPACE_HEALTH_ANALYSIS } from './themeAnalyses/spaceHealth'

/** 各主线的分析合在一起，按主题 id 取 */
export const THEME_ANALYSIS: Record<string, ThemeAnalysis> = {
  ...AI_INFRA_ANALYSIS,
  ...SOFTWARE_PHYSICAL_ANALYSIS,
  ...POWER_RESOURCES_ANALYSIS,
  ...SPACE_HEALTH_ANALYSIS,
  ...FINANCE_ENTERTAINMENT_ANALYSIS,
}
