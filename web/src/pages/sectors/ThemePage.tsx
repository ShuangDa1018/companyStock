import { Link, useParams } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/misc'
import { gicsPath, lineage } from '../../lib/gics'
import { t } from '../../lib/i18n'
import { otherLang, pick } from '../../lib/stocks'
import { findTheme, nodesOfTheme, relatedThemes, THEME_GROUPS, THEMES } from '../../lib/themes'
import { NotFound } from './GicsPage'
import { Breadcrumbs, Code, Disclaimer, LevelTag, SectionTitle, StockChips, ThemePills, UsOnlyNote } from './parts'

/** 投资主题详情：/sectors/themes/:id —— 说明、代表公司、涉及的 GICS 子行业、相关主题 */
export default function ThemePage() {
  const theme = findTheme(useParams().id ?? '')
  useDocumentTitle(theme ? `${pick(theme.name)} · ${t('sectors.title')}` : t('sectors.notFound'))
  if (!theme) return <NotFound />

  const group = THEME_GROUPS.find((g) => g.id === theme.group)!
  const nodes = nodesOfTheme(theme)
  const related = relatedThemes(theme)
  const sameGroup = THEMES.filter((other) => other.group === theme.group && other.id !== theme.id)

  return (
    <article>
      <Breadcrumbs
        items={[
          { to: '/sectors', label: t('sectors.title') },
          { to: '/sectors/themes', label: t('sectors.tab.themes') },
          { label: pick(theme.name) },
        ]}
      />
      <header>
        <div className="flex items-center gap-2">
          <LevelTag level="theme" />
          <span className="text-xs text-muted">{pick(group.name)}</span>
        </div>
        <h1 className="m-0 mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{pick(theme.name)}</h1>
        <p className="m-0 mt-1 text-sm text-muted">{otherLang(theme.name)}</p>
        <p className="m-0 mt-3 max-w-3xl text-[15px] leading-relaxed">{pick(theme.desc)}</p>
        <UsOnlyNote />
      </header>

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

      {sameGroup.length ? (
        <>
          <SectionTitle title={t('sectors.sameGroup', { group: pick(group.name) })} />
          <ThemePills themes={sameGroup} />
        </>
      ) : null}

      <Disclaimer />
    </article>
  )
}
