import type { Peer } from '../../../shared/types'
import { pick } from '../../lib/stocks'
import { t } from '../../lib/i18n'
import { CHAIN_COLUMNS, type ChainLayer, type ThemeAnalysis } from '../../lib/themeAnalysis'
import { ChainMap } from './ChainMap'
import { SectionTitle } from './parts'

/** 投资主题和 GICS 行业共用的 AI 分析视图 */

/** 4 列固定的产业链：上游 / 核心环节 / 下游与渠道 / 需求方；空列不画。公司页的核心列就是本公司，标出名字 */
function chainLayers(analysis: ThemeAnalysis, self?: string): ChainLayer[] {
  return CHAIN_COLUMNS.filter((key) => analysis.chain[key].length).map((key) => {
    const name = key === 'core' && self ? t('company.chain.self', { name: self }) : t(`sectors.chain.${key}`)
    return { name: { zh: name, en: name }, nodes: analysis.chain[key], self: key === 'core' && self != null }
  })
}

/**
 * 投资主题 / 行业页的 AI 分析：结论 → 产业链拓扑 → 投资逻辑 → 看多/看空 → 跟踪指标。
 * 公司页不用这一整块：产业链图放进“生意”（CompanyChainMap），看多/看空单独一节（BullBear）。
 */
export function Analysis({ analysis }: { analysis: ThemeAnalysis }) {
  return (
    <section>
      {(
        <div className="mt-6 rounded-xl border border-accent/25 bg-accent/5 p-4">
          <p className="m-0 mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="rounded bg-accent/12 px-1.5 py-0.5 font-medium text-accent">{t('sectors.ai.badge')}</span>
            <span className="num">{t('sectors.ai.updated', { date: analysis.updated })}</span>
            <span>{t('sectors.ai.disclaimer')}</span>
          </p>
          <p className="m-0 text-[15px] leading-relaxed">{pick(analysis.summary)}</p>
        </div>
      )}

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
export function CompanyChainMap({ analysis, self, peers }: { analysis: ThemeAnalysis; self: string; peers?: Peer[] }) {
  const withRivals = peers != null && analysis.chain.core.some((node) => node.rivals?.length)
  return (
    <>
      <p className="m-0 mb-3 text-sm text-muted">{withRivals ? t('company.chain.detailHintRivals') : t('company.chain.detailHint')}</p>
      <ChainMap layers={chainLayers(analysis, self)} edges={analysis.chain.edges} peers={peers} />
    </>
  )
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
