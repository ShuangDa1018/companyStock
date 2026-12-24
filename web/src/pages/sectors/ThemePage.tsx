import { Link, useParams } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/misc'
import { gicsPath, lineage } from '../../lib/gics'
import { t } from '../../lib/i18n'
import { otherLang, pick } from '../../lib/stocks'
import { THEME_ANALYSIS } from '../../lib/themeAnalysis'
import { findTheme, mainlineColumns, mainlineOf, nodesOfTheme, relatedThemes, STAGE_LABEL, type Theme, themePath } from '../../lib/themes'
import { Analysis } from './AnalysisView'
import { NotFound } from './GicsPage'
import { Breadcrumbs, Code, Disclaimer, LevelTag, SectionTitle, StockChips, ThemePills, UsOnlyNote } from './parts'

/** 投资主题详情：/sectors/themes/:id —— 说明与阶段、所在主线的位置、AI 分析（结论、4 列产业链拓扑、逻辑、驱动与风险）、代表公司、涉及的 GICS 子行业、相关主题 */
export default function ThemePage() {
  const theme = findTheme(useParams().id ?? '')
  useDocumentTitle(theme ? `${pick(theme.name)} · ${t('sectors.title')}` : t('sectors.notFound'))
  if (!theme) return <NotFound />

  const line = mainlineOf(theme)
  const nodes = nodesOfTheme(theme)
  const related = relatedThemes(theme)
  const analysis = THEME_ANALYSIS[theme.id]

  return (
    <article>
      <Breadcrumbs
        items={[
          { to: '/sectors', label: t('sectors.tab.themes') },
          { label: pick(theme.name) },
        ]}
      />
      <header>
        <div className="flex items-center gap-2">
          <LevelTag level="theme" />
          <span className="text-xs text-muted">{pick(line.name)}</span>
          <span className="rounded bg-accent/12 px-1.5 py-0.5 text-[11px] font-medium text-accent">{pick(STAGE_LABEL[theme.stage])}</span>
        </div>
        <h1 className="m-0 mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{pick(theme.name)}</h1>
        <p className="m-0 mt-1 text-sm text-muted">{otherLang(theme.name)}</p>
        <p className="m-0 mt-3 max-w-3xl text-[15px] leading-relaxed">{pick(theme.desc)}</p>
        <p className="m-0 mt-2 text-sm">
          <span className="text-muted">{t('sectors.driver')}：</span>
          {pick(theme.driver)}
        </p>
        <UsOnlyNote />
      </header>

      <SectionTitle title={`${t('sectors.mainline')} · ${pick(line.name)}`} hint={t('sectors.mainlineHint')} />
      <MainlineStrip theme={theme} />

      {analysis ? <Analysis analysis={analysis} /> : null}

      <SectionTitle title={t('sectors.stocks')} />
      <StockChips secids={theme.stocks} />

      {nodes.length ? (
        <>
          <SectionTitle title={t('sectors.themeGics')} hint={t('sectors.themeGicsHint')} />
          <ul className="panel m-0 list-none divide-y divide-separator p-0">
            {nodes.map((node) => (
              <li key={node.code}>
                <Link
                  to={gicsPath(node)}
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 text-foreground no-underline hover:bg-surface-secondary"
                >
                  <Code code={node.code} />
                  <span className="font-medium">{pick(node.name)}</span>
                  <span className="text-xs text-muted">
                    {lineage(node)
                      .slice(0, -1)
                      .map((n) => pick(n.name))
                      .join(' / ')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {related.length ? (
        <>
          <SectionTitle title={t('sectors.relatedThemes')} />
          <ThemePills themes={related} />
        </>
      ) : null}

      <Disclaimer />
    </article>
  )
}

/** 主题在所在主线里的位置：主线的主题按上下游分列排开，当前主题高亮，旁支放在最后 */
function MainlineStrip({ theme }: { theme: Theme }) {
  const line = mainlineOf(theme)
  const columns = mainlineColumns(line)
  const pill = (id: string, dashed = false) => {
    const other = findTheme(id)!
    const on = id === theme.id
    return (
      <Link
        key={id}
        to={themePath(other)}
        aria-current={on ? 'page' : undefined}
        className={`rounded-lg border px-2.5 py-1.5 text-xs no-underline transition-colors ${dashed ? 'border-dashed' : ''} ${
          on ? 'border-accent bg-accent/12 font-semibold text-accent' : 'border-border text-foreground hover:border-accent/60 hover:text-accent'
        }`}
      >
        {pick(other.name)}
      </Link>
    )
  }
  return (
    <div className="panel overflow-x-auto p-3">
      <p className="m-0 mb-3 text-xs leading-relaxed text-muted">{pick(line.thesis)}</p>
      <div className="flex min-w-max items-center gap-2">
        {columns.map((ids, i) => (
          <div key={i} className="flex items-center gap-2">
            {i > 0 ? (
              <span className="text-muted" aria-hidden>
                {line.flow.length ? '→' : '·'}
              </span>
            ) : null}
            <div className="flex flex-col gap-1.5">{ids.map((id) => pill(id))}</div>
          </div>
        ))}
        {line.branch?.length ? (
          <div className="ml-4 flex items-center gap-2 border-l border-separator pl-4">
            <span className="text-xs text-muted">{t('sectors.map.branch')}</span>
            {line.branch.map((id) => pill(id, true))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
