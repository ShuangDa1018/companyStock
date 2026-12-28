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

/** AI 分析：结论 → 产业链拓扑 → 投资逻辑 → 驱动与风险 → 跟踪指标。self 是公司名（公司页用） */
export function Analysis({ analysis, self }: { analysis: ThemeAnalysis; self?: string }) {
  return (
    <section>
      <div className="mt-6 rounded-xl border border-accent/25 bg-accent/5 p-4">
        <p className="m-0 mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded bg-accent/12 px-1.5 py-0.5 font-medium text-accent">{t('sectors.ai.badge')}</span>
          <span className="num">{t('sectors.ai.updated', { date: analysis.updated })}</span>
          <span>{t('sectors.ai.disclaimer')}</span>
        </p>
        <p className="m-0 text-[15px] leading-relaxed">{pick(analysis.summary)}</p>
      </div>

      <SectionTitle title={t('sectors.ai.chain')} hint={self ? t('company.chain.detailHint') : t('sectors.ai.chainHint')} />
      <ChainMap layers={chainLayers(analysis, self)} edges={analysis.chain.edges} />

      <SectionTitle title={t('sectors.ai.logic')} />
      <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {analysis.logic.map((step, i) => (
          <li key={i} className="panel relative p-3 text-sm leading-relaxed">
            <span className="num mb-1 block text-xs font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
            {pick(step)}
          </li>
        ))}
      </ol>

      <div className="grid gap-x-8 sm:grid-cols-2">
        <div>
          <SectionTitle title={t('sectors.ai.drivers')} />
          <Points items={analysis.drivers} tone="text-success" mark="+" />
        </div>
        <div>
          <SectionTitle title={t('sectors.ai.risks')} />
          <Points items={analysis.risks} tone="text-danger" mark="−" />
        </div>
      </div>

      <SectionTitle title={t('sectors.ai.watch')} hint={t('sectors.ai.watchHint')} />
      <Points items={analysis.watch} tone="text-accent" mark="◎" />
    </section>
  )
}

function Points({ items, tone, mark }: { items: ThemeAnalysis['risks']; tone: string; mark: string }) {
  return (
    <ul className="m-0 list-none space-y-2 p-0">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
          <span className={`num w-3 shrink-0 text-center font-semibold ${tone}`} aria-hidden>
            {mark}
          </span>
          <span>{pick(item)}</span>
        </li>
      ))}
    </ul>
  )
}
