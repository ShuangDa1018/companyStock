import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { type GicsNode, gicsPath, type Level } from '../../lib/gics'
import { t } from '../../lib/i18n'
import { useMarket } from '../../lib/market'
import { pick, stockName, ticker } from '../../lib/stocks'
import { STAGE_LABEL, type Theme, themePath } from '../../lib/themes'
import { NEW_TAB } from '../../lib/openCompany'

export type Crumb = { to?: string; label: string }

/** 面包屑：行业板块 / 45 信息技术 / 4530 半导体与半导体设备 / … */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 ? <span aria-hidden>/</span> : null}
          {item.to ? (
            <Link to={item.to} className="text-muted no-underline hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground" aria-current="page">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  )
}

/** GICS 节点链 → 面包屑；最后一级默认不加链接（就是当前页） */
export const nodeCrumbs = (lineage: GicsNode[], linkLast = false): Crumb[] =>
  lineage.map((node, i) => ({
    to: i < lineage.length - 1 || linkLast ? gicsPath(node) : undefined,
    label: `${node.code} ${pick(node.name)}`,
  }))

const LEVEL_TONE: Record<Level | 'theme', string> = {
  1: 'bg-accent/12 text-accent',
  2: 'bg-success/12 text-success',
  3: 'bg-default text-foreground',
  4: 'bg-default text-muted',
  theme: 'bg-warning/15 text-warning',
}

/** 层级标签：一级行业 / 行业组 / 行业 / 子行业 / 投资主题 */
export function LevelTag({ level }: { level: Level | 'theme' }) {
  return (
    <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] whitespace-nowrap ${LEVEL_TONE[level]}`}>
      {t(`sectors.level.${level}`)}
    </span>
  )
}

/** GICS 代码 */
export function Code({ code, className = '' }: { code: string; className?: string }) {
  return <span className={`num text-xs text-muted ${className}`}>{code}</span>
}

/** 代表公司：代码 + 名称，点进公司页 */
export function StockChips({ secids }: { secids: string[] }) {
  if (!secids.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {secids.map((secid) => (
        <Link
          key={secid}
          to={`/c/${encodeURIComponent(secid)}`} {...NEW_TAB}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-foreground no-underline transition-colors hover:border-accent/60 hover:text-accent"
        >
          <span className="num font-semibold">{ticker(secid)}</span>
          <span className="text-muted">{stockName(secid)}</span>
        </Link>
      ))}
    </div>
  )
}

/** 投资主题卡片：名称、一句话说明、成分股代码；主题总览页和首页共用 */
export function ThemeCard({ theme }: { theme: Theme }) {
  return (
    <Link to={themePath(theme)} className="panel group flex flex-col p-4 text-foreground no-underline hover:border-accent/60">
      <div className="flex items-start justify-between gap-2">
        <h3 className="m-0 text-base font-semibold group-hover:text-accent">{pick(theme.name)}</h3>
        <span className="shrink-0 rounded bg-accent/12 px-1.5 py-0.5 text-[11px] font-medium text-accent">{pick(STAGE_LABEL[theme.stage])}</span>
      </div>
      <p className="m-0 mt-1 text-sm text-muted">{pick(theme.desc)}</p>
      <div className="mt-auto pt-3">
        <TickerList secids={theme.stocks} max={8} />
      </div>
    </Link>
  )
}

/** 只显示股票代码的紧凑版，用在分类树的行里 */
export function TickerList({ secids, max = 6 }: { secids: string[]; max?: number }) {
  if (!secids.length) return null
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-0.5">
      {secids.slice(0, max).map((secid) => (
        <Link
          key={secid}
          to={`/c/${encodeURIComponent(secid)}`} {...NEW_TAB}
          title={stockName(secid)}
          className="num text-xs text-muted no-underline hover:text-accent"
        >
          {ticker(secid)}
        </Link>
      ))}
      {secids.length > max ? <span className="num text-xs text-muted">+{secids.length - max}</span> : null}
    </span>
  )
}

export function ThemePills({ themes }: { themes: Theme[] }) {
  if (!themes.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {themes.map((theme) => (
        <Link
          key={theme.id}
          to={themePath(theme)}
          className="inline-flex items-center rounded-full bg-warning/12 px-2.5 py-0.5 text-xs text-foreground no-underline transition-colors hover:bg-warning/25"
        >
          {pick(theme.name)}
        </Link>
      ))}
    </div>
  )
}

/** 总览页的两个标签：GICS 行业分类 / 投资主题 */
export function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mt-8 mb-3">
      <h2 className="m-0 text-lg font-semibold tracking-tight">{title}</h2>
      {hint ? <p className="m-0 mt-1 text-sm text-muted">{hint}</p> : null}
    </div>
  )
}

/** 选了 A股·港股 时提示代表公司只有美股 */
export function UsOnlyNote() {
  const market = useMarket()
  if (market === 'us') return null
  return <p className="m-0 mt-3 text-xs text-muted">{t('sectors.usOnly')}</p>
}

export function Disclaimer() {
  return <p className="m-0 mt-10 text-xs text-muted">{t('sectors.disclaimer')}</p>
}
