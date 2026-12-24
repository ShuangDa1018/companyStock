import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/misc'
import {
  ALL_NODES,
  countBelow,
  type GicsNode,
  gicsPath,
  type Level,
  lineage,
  SECTOR_DESC,
  SECTORS,
  TOTALS,
} from '../../lib/gics'
import { t } from '../../lib/i18n'
import { pick, type Text } from '../../lib/stocks'
import { THEME_GROUPS, themePath, THEMES, themesForNode } from '../../lib/themes'
import { GicsTree } from './GicsTree'
import { Code, Disclaimer, LevelTag, SectionTitle, ThemeCard, ThemePills, UsOnlyNote } from './parts'

/**
 * 行业板块总览，两种视图，标题旁可互相切换：
 * /sectors       投资主题（默认），按主题分组
 * /sectors/gics  GICS 四级行业分类（11 → 25 → 74 → 163），一级行业卡片 + 可展开的完整分类树
 * 只讲分类结构，不含行情与评分。
 */
export default function SectorsHome() {
  const { pathname } = useLocation()
  const themesTab = !pathname.replace(/\/$/, '').endsWith('/gics')
  const title = themesTab ? t('sectors.tab.themes') : t('sectors.tab.gics')
  useDocumentTitle(`${title} · ${t('sectors.title')}`)
  const [query, setQuery] = useState('')
  const q = norm(query)

  return (
    <article>
      <header>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <Link
            to={themesTab ? '/sectors/gics' : '/sectors'}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-muted no-underline transition-colors hover:border-accent/60 hover:text-accent"
          >
            <span aria-hidden>⇄</span>
            {themesTab ? t('sectors.switchToGics') : t('sectors.switchToThemes')}
          </Link>
        </div>
        <p className="m-0 mt-2 max-w-3xl text-sm text-muted">
          {themesTab ? t('sectors.introThemes') : t('sectors.introGics')}
        </p>
        <UsOnlyNote />
      </header>

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('sectors.search')}
        aria-label={t('sectors.search')}
        className="mt-5 w-full max-w-md rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
      />

      {q ? <SearchResults q={q} /> : themesTab ? <ThemesView /> : <GicsView />}

      <Disclaimer />
    </article>
  )
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '')

function GicsView() {
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const allOpen = open.size === SECTORS.length
  const toggle = (code: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })

  return (
    <>
      <LevelStrip />
      <p className="m-0 mt-2 max-w-3xl text-xs text-muted">{t('sectors.gicsNote')}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SECTORS.map((sector) => (
          <SectorCard key={sector.code} sector={sector} />
        ))}
      </div>

      <div className="mt-10 mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="m-0 text-lg font-semibold tracking-tight">{t('sectors.fullTree')}</h2>
          <p className="m-0 mt-1 text-sm text-muted">{t('sectors.fullTreeHint')}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(allOpen ? new Set() : new Set(SECTORS.map((s) => s.code)))}
          className="cursor-pointer rounded-md border border-border bg-transparent px-2.5 py-1 text-xs text-muted hover:text-foreground"
        >
          {allOpen ? t('sectors.collapseAll') : t('sectors.expandAll')}
        </button>
      </div>
      <div className="panel divide-y divide-separator">
        {SECTORS.map((sector) => {
          const expanded = open.has(sector.code)
          const counts = countBelow(sector)
          return (
            <section key={sector.code}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => toggle(sector.code)}
                className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3 text-left text-foreground hover:bg-surface-secondary"
              >
                <span className={`text-muted transition-transform ${expanded ? 'rotate-90' : ''}`} aria-hidden>
                  ›
                </span>
                <Code code={sector.code} className="w-6" />
                <span className="font-semibold">{pick(sector.name)}</span>
                <span className="ml-auto text-xs text-muted">{t('sectors.countsShort', countParams(counts))}</span>
              </button>
              {expanded ? (
                <div className="px-4 pb-4 pl-11">
                  <GicsTree nodes={sector.children} />
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    </>
  )
}

const countParams = (c: Record<Level, number>) => ({ groups: c[2], industries: c[3], subs: c[4] })

/** 11 → 25 → 74 → 163 */
function LevelStrip() {
  const levels: Level[] = [1, 2, 3, 4]
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
      {levels.map((level, i) => (
        <span key={level} className="flex items-center gap-2">
          {i > 0 ? <span className="text-muted" aria-hidden>→</span> : null}
          <span className="num text-lg font-semibold">{TOTALS[level]}</span>
          <LevelTag level={level} />
        </span>
      ))}
    </div>
  )
}

function SectorCard({ sector }: { sector: GicsNode }) {
  const counts = countBelow(sector)
  return (
    <section className="panel flex flex-col p-4">
      <Link to={gicsPath(sector)} className="group text-foreground no-underline">
        <div className="flex items-baseline gap-2">
          <Code code={sector.code} />
          <h3 className="m-0 text-base font-semibold group-hover:text-accent">{pick(sector.name)}</h3>
        </div>
        <p className="m-0 mt-0.5 text-xs text-muted">{t('sectors.counts', countParams(counts))}</p>
      </Link>
      <p className="m-0 mt-2 text-sm text-muted">{pick(SECTOR_DESC[sector.code])}</p>
      <ul className="m-0 mt-3 list-none space-y-1 p-0 text-sm">
        {sector.children.map((group) => (
          <li key={group.code} className="flex items-baseline gap-2">
            <Code code={group.code} />
            <Link to={gicsPath(group)} className="text-foreground no-underline hover:text-accent">
              {pick(group.name)}
            </Link>
          </li>
        ))}
      </ul>
      <SectorThemes sector={sector} />
    </section>
  )
}

function SectorThemes({ sector }: { sector: GicsNode }) {
  const themes = themesForNode(sector)
  if (!themes.length) return null
  return (
    <div className="mt-auto pt-3">
      <div className="border-t border-separator pt-3">
        <ThemePills themes={themes} />
      </div>
    </div>
  )
}

function ThemesView() {
  return (
    <>
      <p className="m-0 mt-4 max-w-3xl text-sm text-muted">{t('sectors.themesIntro', { count: THEMES.length })}</p>
      {THEME_GROUPS.map((group) => {
        const list = THEMES.filter((theme) => theme.group === group.id)
        if (!list.length) return null
        return (
          <section key={group.id}>
            <SectionTitle title={pick(group.name)} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((theme) => (
                <ThemeCard key={theme.id} theme={theme} />
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}

type Hit = { key: string; level: Level | 'theme'; to: string; code?: string; name: Text; path: string }

/** 搜索：四级分类 + 投资主题，按名称（中英）或 GICS 代码 */
function SearchResults({ q }: { q: string }) {
  const hits = useMemo(() => {
    const all: Hit[] = [
      ...ALL_NODES.map((node) => ({
        key: node.code,
        level: node.level,
        to: gicsPath(node),
        code: node.code,
        name: node.name,
        path: lineage(node)
          .slice(0, -1)
          .map((n) => pick(n.name))
          .join(' / '),
      })),
      ...THEMES.map((theme) => ({
        key: `theme:${theme.id}`,
        level: 'theme' as const,
        to: themePath(theme),
        name: theme.name,
        path: pick(THEME_GROUPS.find((g) => g.id === theme.group)!.name),
      })),
    ]
    return all.filter((hit) => hit.code?.startsWith(q) || norm(hit.name.zh).includes(q) || norm(hit.name.en).includes(q))
  }, [q])

  if (!hits.length) return <p className="mt-6 text-sm text-muted">{t('sectors.noMatch')}</p>
  return (
    <>
      <p className="m-0 mt-4 text-xs text-muted">{t('sectors.hits', { count: hits.length })}</p>
      <ul className="panel m-0 mt-2 list-none divide-y divide-separator p-0">
        {hits.map((hit) => (
          <li key={hit.key}>
            <Link to={hit.to} className="flex items-center gap-3 px-4 py-2.5 text-foreground no-underline hover:bg-surface-secondary">
              <LevelTag level={hit.level} />
              {hit.code ? <Code code={hit.code} /> : null}
              <span className="font-medium">{pick(hit.name)}</span>
              {hit.path ? <span className="min-w-0 truncate text-xs text-muted">{hit.path}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
