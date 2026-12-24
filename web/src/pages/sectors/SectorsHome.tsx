import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/misc'
import {
  ALL_NODES,
  countBelow,
  gicsPath,
  type Level,
  lineage,
  SECTORS,
  TOTALS,
} from '../../lib/gics'
import { t } from '../../lib/i18n'
import { pick, type Text } from '../../lib/stocks'
import type { ChainLayer } from '../../lib/themeAnalysis'
import {
  CROSS_LINKS,
  findTheme,
  type Mainline,
  mainlineColumns,
  MAINLINES,
  STAGE_LABEL,
  type ThemeGroupId,
  themePath,
  THEMES,
} from '../../lib/themes'
import { ChainMap } from './ChainMap'
import { SectorLane, StyleLegend } from './IndustryParts'
import { GicsTree } from './GicsTree'
import { Code, Disclaimer, LevelTag, SectionTitle, UsOnlyNote } from './parts'

/**
 * 行业板块总览，两种视图，标题旁可互相切换：
 * /sectors       投资主题（默认）：9 条主线的泳道全景图，按主线筛选
 * /sectors/gics  GICS 四级行业分类（11 → 25 → 74 → 163）：行业全景（每个一级行业一行，按属性标色）+ 可展开的完整分类树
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

      <SectionTitle title={t('sectors.gicsMap')} hint={t('sectors.gicsMapHint')} />
      <StyleLegend />
      <div className="mt-3 divide-y divide-separator border-y border-separator">
        {SECTORS.map((sector) => (
          <SectorLane key={sector.code} sector={sector} />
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

/**
 * 投资主题视图：9 条主线泳道。每条主线一行：左边是主线名和一句话逻辑，右边是主线里的主题按上下游排成的小链路图。
 * 悬停一个主题：同一主线里高亮它的上下游；其他主线里和它有联系的主题（CROSS_LINKS）亮起并标出关系，其余变淡。
 * 顶部标签按主线筛选（只看这一行）。
 */
function ThemesView() {
  const [only, setOnly] = useState<ThemeGroupId | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  // 和悬停主题有跨主线联系的主题 → 标签文字
  const partners = useMemo(() => {
    const map = new Map<string, string>()
    if (!hovered) return map
    for (const [from, to, label] of CROSS_LINKS) {
      if (from === hovered) map.set(to, `${t('sectors.map.downstream')} · ${pick(label)}`)
      if (to === hovered) map.set(from, `${t('sectors.map.upstream')} · ${pick(label)}`)
    }
    return map
  }, [hovered])
  const focus = useMemo(() => (hovered && partners.size ? new Set([hovered, ...partners.keys()]) : null), [hovered, partners])
  const lines = only ? MAINLINES.filter((line) => line.id === only) : MAINLINES

  return (
    <>
      <p className="m-0 mt-4 max-w-3xl text-sm text-muted">{t('sectors.themesIntro', { lines: MAINLINES.length, count: THEMES.length })}</p>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={t('sectors.map.filter')}>
        {[null, ...MAINLINES.map((line) => line.id)].map((id) => {
          const on = only === id
          const name = id ? pick(MAINLINES.find((line) => line.id === id)!.name) : t('sectors.map.all')
          return (
            <button
              key={id ?? 'all'}
              type="button"
              aria-pressed={on}
              onClick={() => setOnly(on ? null : id)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
                on ? 'border-accent bg-accent/12 text-accent' : 'border-border bg-transparent text-muted hover:border-accent/60 hover:text-foreground'
              }`}
            >
              {name}
            </button>
          )
        })}
      </div>

      <SectionTitle title={t('sectors.map.title')} hint={t('sectors.map.hint')} />
      <p className="m-0 -mt-1 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {(['early', 'scaling', 'mature'] as const).map((stage) => (
          <span key={stage}>
            <span className="font-medium text-accent">{pick(STAGE_LABEL[stage])}</span> {t(`sectors.stage.${stage}`)}
          </span>
        ))}
      </p>
      <div className="divide-y divide-separator border-y border-separator">
        {lines.map((line) => (
          <Lane key={line.id} line={line} index={MAINLINES.indexOf(line)} focus={focus} badges={partners} onHover={setHovered} />
        ))}
      </div>
    </>
  )
}

/** 一条主线的泳道 */
function Lane({
  line,
  index,
  focus,
  badges,
  onHover,
}: {
  line: Mainline
  index: number
  focus: Set<string> | null
  badges: Map<string, string>
  onHover: (id: string | null) => void
}) {
  const layers = useMemo<ChainLayer[]>(
    () =>
      mainlineColumns(line).map((ids) => ({
        name: { zh: '', en: '' },
        nodes: ids.map((id) => {
          const theme = findTheme(id)!
          return { id, label: theme.name, tag: STAGE_LABEL[theme.stage], role: theme.driver, to: themePath(theme) }
        }),
      })),
    [line],
  )
  const edges = useMemo(() => line.flow.map(([from, to, label]) => ({ from, to, label })), [line])
  const branch = (line.branch ?? []).flatMap((id) => findTheme(id) ?? [])

  return (
    <section className="grid gap-x-8 gap-y-3 py-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <div className="num text-xs font-semibold text-accent">{String(index + 1).padStart(2, '0')}</div>
        <h3 className="m-0 mt-0.5 text-base font-semibold">{pick(line.name)}</h3>
        <p className="m-0 mt-1.5 text-xs leading-relaxed text-muted">{pick(line.thesis)}</p>
        {branch.length ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {t('sectors.map.branch')}
            {branch.map((theme) => (
              <Link
                key={theme.id}
                to={themePath(theme)}
                className="rounded-full border border-dashed border-border px-2 py-0.5 text-foreground no-underline hover:border-accent/60 hover:text-accent"
              >
                {pick(theme.name)} · {pick(STAGE_LABEL[theme.stage])}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
      <div className="min-w-0">
        <ChainMap layers={layers} edges={edges} focus={focus} badges={badges} onActiveChange={onHover} compact colWidth={176} />
      </div>
    </section>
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
        path: pick(MAINLINES.find((line) => line.id === theme.group)!.name),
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
