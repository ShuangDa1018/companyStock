import type { Peer } from '../../../shared/types'
import { pick } from '../../lib/stocks'
import { t } from '../../lib/i18n'
import { CHAIN_COLUMNS, type ChainEdge, type ChainLayer, type ChainNode, type ThemeAnalysis } from '../../lib/themeAnalysis'
import { ChainMap } from './ChainMap'
import { SectionTitle } from './parts'

/** 投资主题和 GICS 行业共用的 AI 分析视图 */

/** 4 列固定的产业链：上游 / 核心环节 / 下游与渠道 / 需求方；空列不画。公司页的核心列就是本公司，标出名字 */
function chainLayers(analysis: ThemeAnalysis): ChainLayer[] {
  return CHAIN_COLUMNS.filter((key) => analysis.chain[key].length).map((key) => {
    const name = t(`sectors.chain.${key}`)
    return { name: { zh: name, en: name }, nodes: analysis.chain[key] }
  })
}

/**
 * 投资主题 / 行业页的 AI 分析：结论 → 产业链拓扑 → 投资逻辑 → 看多/看空 → 跟踪指标。
 * 公司页不用这一整块：产业链图放进“生意”（CompanyChainMap），看多/看空单独一节（BullBear）。
 */
export function Analysis({ analysis }: { analysis: ThemeAnalysis }) {
  return (
    <section>
      {
        <div className="mt-6 rounded-xl border border-accent/25 bg-accent/5 p-4">
          <p className="m-0 mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="rounded bg-accent/12 px-1.5 py-0.5 font-medium text-accent">{t('sectors.ai.badge')}</span>
            <span className="num">{t('sectors.ai.updated', { date: analysis.updated })}</span>
            <span>{t('sectors.ai.disclaimer')}</span>
          </p>
          <p className="m-0 text-[15px] leading-relaxed">{pick(analysis.summary)}</p>
        </div>
      }

      <SectionTitle title={t('sectors.ai.chain')} hint={t('sectors.ai.chainHint')} />
      <ChainMap layers={chainLayers(analysis)} edges={analysis.chain.edges} />

      {!analysis.logic.length ? null : (
        <>
          <SectionTitle title={t('sectors.ai.logic')} />
          <ol className="m-0 list-none space-y-2.5 p-0">
            {analysis.logic.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="num w-6 shrink-0 pt-px text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
                <span>{pick(step)}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <BullBear analysis={analysis} className="mt-8" />

      {!analysis.watch.length ? null : (
        <>
          <SectionTitle title={t('sectors.ai.watch')} hint={t('sectors.ai.watchHint')} />
          <Points items={analysis.watch} />
        </>
      )}
    </section>
  )
}

/** 公司页“生意”开头用：只有产业链图（本公司那列带占营收） */
/**
 * 公司页的产业链只画 3 列：上游 / 本公司 / 客户。
 * 下游渠道和需求方合成“客户”：只是把货转给需求方的渠道（如“直接销售”）去掉，
 * 本公司 → 渠道 → 客户 的连线改成本公司直连客户（沿用渠道 → 客户那条线的说明）；
 * 有具体公司或营收占比的渠道（运营商、应用商店）留在客户列。
 */
function companyChain(analysis: ThemeAnalysis, self: string): { layers: ChainLayer[]; edges: ChainEdge[] } {
  const { upstream, core, downstream, demand, edges } = analysis.chain
  const demandIds = new Set(demand.map((n) => n.id))
  const downIds = new Set(downstream.map((n) => n.id))
  const feedsDemand = (id: string) => edges.some((e) => e.from === id && demandIds.has(e.to))
  const keep = (n: ChainNode) => !feedsDemand(n.id) || (n.stocks?.length ?? 0) > 0 || n.revenueShare != null
  const dropped = new Set(downstream.filter((n) => !keep(n)).map((n) => n.id))

  const out: ChainEdge[] = []
  const seen = new Set<string>()
  const add = (e: ChainEdge) => {
    const k = `${e.from}>${e.to}`
    if (seen.has(k) || e.from === e.to) return
    seen.add(k)
    out.push(e)
  }
  for (const e of edges) {
    // 渠道 → 需求方：合并后在同一列，不画；改成 本公司 → 需求方
    if (downIds.has(e.from) && demandIds.has(e.to)) {
      for (const inbound of edges.filter((x) => x.to === e.from && !downIds.has(x.from))) add({ ...e, from: inbound.from })
      continue
    }
    if (dropped.has(e.to) || dropped.has(e.from)) continue
    add(e)
  }

  // 占营收在一列里要能相加。渠道和需求方常是同一笔钱的两种口径（英伟达：前三大直接客户 ODM 36% 与云厂商 51.9% 重叠），
  // 加起来超过 100% 时：需求方的占比都留，渠道的占比挑一组让总和不超过 100% 且尽量大，其余不显示；还超就整列不显示
  const channels = downstream.filter((n) => !dropped.has(n.id))
  const sum = (nodes: ChainNode[]) => nodes.reduce((total, n) => total + (n.revenueShare?.pct ?? 0), 0)
  const shared = channels.filter((n) => n.revenueShare)
  let keepShare = new Set(shared.map((n) => n.id))
  if (sum([...channels, ...demand]) > 105) {
    const base = sum(demand)
    let best = -1
    for (let mask = 0; mask < 1 << shared.length; mask++) {
      const pick = shared.filter((_, i) => mask & (1 << i))
      const total = base + sum(pick)
      if (total <= 105 && total > best) [best, keepShare] = [total, new Set(pick.map((n) => n.id))]
    }
    if (best < 0) keepShare = new Set()
  }
  const hideAll = sum(demand) > 105
  const customers = [...channels, ...demand].map((n) =>
    n.revenueShare && (hideAll || (downIds.has(n.id) && !keepShare.has(n.id))) ? { ...n, revenueShare: undefined } : n,
  )

  const name = (s: string) => ({ zh: s, en: s })
  const layers: ChainLayer[] = [
    { name: name(t('sectors.chain.upstream')), nodes: upstream },
    { name: name(t('company.chain.self', { name: self })), nodes: core, self: true },
    { name: name(t('company.chain.customers')), nodes: customers },
  ]
  return { layers: layers.filter((l) => l.nodes.length), edges: out }
}

export function CompanyChainMap({ analysis, self, peers }: { analysis: ThemeAnalysis; self: string; peers?: Peer[] }) {
  const { layers, edges } = companyChain(analysis, self)
  return <ChainMap layers={layers} edges={edges} peers={peers} />
}

/** 驱动因素 / 主要风险左右两张卡 */
export function BullBear({ analysis, className = '' }: { analysis: Pick<ThemeAnalysis, 'drivers' | 'risks'>; className?: string }) {
  return (
    <div className={`grid gap-4 md:grid-cols-2 ${className}`}>
      <Side title={t('sectors.ai.drivers')} items={analysis.drivers} tone="success" mark="+" />
      <Side title={t('sectors.ai.risks')} items={analysis.risks} tone="danger" mark="−" />
    </div>
  )
}

/** 看多 / 看空一张卡：左边一道色条区分方向 */
function Side({ title, items, tone, mark }: { title: string; items: ThemeAnalysis['risks']; tone: 'success' | 'danger'; mark: string }) {
  const color = tone === 'success' ? 'text-success' : 'text-danger'
  const bar = tone === 'success' ? 'before:bg-success' : 'before:bg-danger'
  return (
    <div className={`panel relative overflow-hidden p-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 ${bar}`}>
      <h3 className={`m-0 mb-3 text-sm font-semibold ${color}`}>{title}</h3>
      <ul className="m-0 list-none space-y-2.5 p-0">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
            <span className={`num w-3 shrink-0 text-center font-semibold ${color}`} aria-hidden>
              {mark}
            </span>
            <span>{pick(item)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Points({ items }: { items: ThemeAnalysis['watch'] }) {
  return (
    <ul className="m-0 list-none space-y-2 p-0">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
          <span className="num w-3 shrink-0 text-center font-semibold text-accent" aria-hidden>
            ◎
          </span>
          <span>{pick(item)}</span>
        </li>
      ))}
    </ul>
  )
}
