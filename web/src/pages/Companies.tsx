import { Card, Skeleton } from '@heroui/react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { HeatItem, Heatmap, QuoteLite } from '../../shared/types'
import { Change } from '../components/ui/Change'
import { useDocumentTitle } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { formatMoney, formatPct, formatPrice } from '../lib/format'
import { isEn, t } from '../lib/i18n'
import { MARKETS, type MarketId, useMarket } from '../lib/market'
import { FEATURED } from '../lib/markets'
import { sectorName } from '../lib/sectors'
import { NEW_TAB } from '../lib/openCompany'

/**
 * 公司栏的总览页：精选公司 + 行业涨跌（上一交易日）+ 行业热力图，市场跟随顶栏的市场选择（美股 / A 股）。
 * 点任一家公司进入详情页；详情页左上角可返回这里。
 */
export default function CompaniesPage() {
  useDocumentTitle(t('companies.title'))
  const market = useMarket()
  const heat = useApi<Heatmap>(api.heatmap(market), { refreshMs: 60_000 })
  const sectors = useMemo(() => groupSectors(heat.data?.items ?? []), [heat.data])
  const status =
    heat.loading && !heat.data ? 'loading' : heat.error ? 'error' : !sectors.length ? 'empty' : 'ready'
  const fallback =
    status === 'error' ? heat.error : heat.data?.building ? t('ranking.building') : t('ranking.empty')

  return (
    <div className="space-y-12">
      <FeaturedCompanies />
      <SectorChanges sectors={sectors} asOf={heat.data?.asOf} status={status} fallback={fallback} />
      <SectorHeatmap sectors={sectors} asOf={heat.data?.asOf} status={status} fallback={fallback} market={market} />
    </div>
  )
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 className="m-0 text-xl font-semibold tracking-tight">{title}</h2>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </div>
  )
}

function FeaturedCompanies() {
  const market = useMarket()
  const featured = FEATURED[market]
  const label = MARKETS.find((item) => item.id === market)?.label() ?? ''
  const { data } = useApi<{ quotes: QuoteLite[] }>(api.quotes(featured.map((item) => item.secid)), {
    refreshMs: 15_000,
  })
  const quoteOf = (secid: string) => data?.quotes.find((entry) => entry.secid === secid)

  return (
    <section>
      <SectionTitle title={t('companies.featured', { label })} hint={t('home.liveQuotesMayDelayed')} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((item) => {
          const quote = quoteOf(item.secid)
          return (
            <Link key={item.secid} to={`/c/${item.secid}`} {...NEW_TAB} className="group no-underline">
              <Card className="h-full transition-[background-color,translate] duration-200 group-hover:-translate-y-0.5 group-hover:bg-surface-secondary motion-reduce:transition-none">
                <Card.Content className="flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-default text-sm font-semibold">
                      {item.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-semibold">
                        {isEn() ? item.name : quote?.name || item.name}
                      </p>
                      <p className="m-0 text-xs text-muted">{item.hint}</p>
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <span className="num text-lg font-medium">
                      {quote ? formatPrice(quote.price, quote.currency) : <span className="text-muted">—</span>}
                    </span>
                    {quote ? <Change value={quote.changePercent} badge /> : null}
                  </div>
                </Card.Content>
              </Card>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

// ---------- 行业热力图 ----------

type Rect = { x: number; y: number; w: number; h: number }
type Placed<T> = { item: T; rect: Rect }

/** Squarified treemap：按面积把 items 铺进 rect，尽量让每块接近正方形。values 需降序。 */
function squarify<T>(items: T[], value: (item: T) => number, rect: Rect): Placed<T>[] {
  const total = items.reduce((sum, item) => sum + value(item), 0)
  if (!items.length || total <= 0 || rect.w <= 0 || rect.h <= 0) return []
  const scale = (rect.w * rect.h) / total
  const areas = items.map((item) => value(item) * scale)
  const out: Placed<T>[] = []
  let { x, y, w, h } = rect
  let start = 0

  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0)
    const max = Math.max(...row)
    const min = Math.min(...row)
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
  }

  while (start < areas.length) {
    const side = Math.min(w, h)
    let end = start + 1
    while (end < areas.length && worst(areas.slice(start, end + 1), side) <= worst(areas.slice(start, end), side)) end++
    const row = areas.slice(start, end)
    const sum = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      // 竖着放一列
      const colW = sum / h
      let cy = y
      row.forEach((area, i) => {
        const cellH = area / colW
        out.push({ item: items[start + i], rect: { x, y: cy, w: colW, h: cellH } })
        cy += cellH
      })
      x += colW
      w -= colW
    } else {
      const rowH = sum / w
      let cx = x
      row.forEach((area, i) => {
        const cellW = area / rowH
        out.push({ item: items[start + i], rect: { x: cx, y, w: cellW, h: rowH } })
        cx += cellW
      })
      y += rowH
      h -= rowH
    }
    start = end
  }
  return out
}

/** 涨跌幅（小数，0.01 = 1%）→ 底色深浅：±3% 封顶，分五档 */
function tileClass(change: number | null): string {
  if (change == null || change === 0) return 'bg-default text-foreground'
  const level = Math.min(4, Math.floor((Math.abs(change) * 100) / 0.75))
  const up = ['bg-up/25', 'bg-up/45', 'bg-up/65', 'bg-up/80', 'bg-up']
  const down = ['bg-down/25', 'bg-down/45', 'bg-down/65', 'bg-down/80', 'bg-down']
  return `${(change > 0 ? up : down)[level]} ${level >= 2 ? 'text-white' : 'text-foreground'}`
}

// 热力图画布的逻辑尺寸（宽:高），渲染时按百分比铺满容器
const W = 1200
const H = 800

type Sector = { name: string; cap: number; change: number | null; up: number; down: number; items: HeatItem[] }

/** 按板块分组：板块按总市值降序，板块内公司按市值降序；板块涨跌按市值加权 */
function groupSectors(all: HeatItem[]): Sector[] {
  const groups = new Map<string, HeatItem[]>()
  for (const item of all) {
    if (!item.marketCap || item.marketCap <= 0) continue
    const list = groups.get(item.sector) ?? []
    list.push(item)
    groups.set(item.sector, list)
  }
  return [...groups.entries()]
    .map(([name, items]) => {
      items.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
      const cap = items.reduce((sum, item) => sum + (item.marketCap ?? 0), 0)
      const weighted = items.filter((item) => item.changePercent != null)
      const weight = weighted.reduce((sum, item) => sum + (item.marketCap ?? 0), 0)
      const change = weight
        ? weighted.reduce((sum, item) => sum + (item.changePercent ?? 0) * (item.marketCap ?? 0), 0) / weight
        : null
      const up = weighted.filter((item) => (item.changePercent ?? 0) > 0).length
      const down = weighted.filter((item) => (item.changePercent ?? 0) < 0).length
      return { name, cap, change, up, down, items }
    })
    .sort((a, b) => b.cap - a.cap)
}

type SectionProps = { sectors: Sector[]; asOf?: string; status: 'loading' | 'error' | 'empty' | 'ready'; fallback: string }

/** 行业涨跌：上一交易日收盘，各板块市值加权涨跌幅，横向条形图，零轴居中 */
function SectorChanges({ sectors, asOf, status, fallback }: SectionProps) {
  const rows = [...sectors].sort((a, b) => (b.change ?? -Infinity) - (a.change ?? -Infinity))
  // 涨跌幅是小数；刻度至少 ±0.5%，免得小波动被放大成满格
  const max = Math.max(0.005, ...rows.map((row) => Math.abs(row.change ?? 0)))

  return (
    <section>
      <SectionTitle
        title={t('companies.sectorChange')}
        hint={asOf ? t('companies.sectorChangeHint', { date: asOf }) : t('companies.sectorChangeHintNoDate')}
      />
      {status === 'loading' ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : status !== 'ready' ? (
        <p className="text-sm text-muted">{fallback}</p>
      ) : (
        <div className="panel p-4">
          <ul className="m-0 list-none space-y-1.5 p-0">
            {rows.map((row) => {
              const value = row.change ?? 0
              const width = `${(Math.abs(value) / max) * 50}%`
              return (
                <li
                  key={row.name || 'other'}
                  className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)_4.5rem_6rem]"
                >
                  <span className="truncate">{sectorName(row.name)}</span>
                  <span className="relative h-5">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-separator" aria-hidden />
                    <span
                      className={`absolute inset-y-0.5 rounded-sm ${value >= 0 ? 'left-1/2 bg-up' : 'right-1/2 bg-down'}`}
                      style={{ width }}
                      aria-hidden
                    />
                  </span>
                  <Change value={row.change} className="text-right text-xs" />
                  <span className="hidden text-right text-xs text-muted sm:inline">
                    {t('companies.upDown', { up: row.up, down: row.down })}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

function SectorHeatmap({ sectors, asOf, status, fallback, market }: SectionProps & { market: MarketId }) {
  // 市值差距上千倍，小公司按真实比例只剩一条细线写不下代码；给每家设一个最小面积（总市值的 0.08%）
  const minCap = useMemo(() => sectors.reduce((sum, s) => sum + s.cap, 0) * 0.0008, [sectors])
  const layout = useMemo(
    () =>
      squarify(sectors, (sector) => sector.items.reduce((sum, i) => sum + Math.max(i.marketCap ?? 0, minCap), 0), {
        x: 0, y: 0, w: W, h: H,
      }),
    [sectors, minCap],
  )

  return (
    <section>
      <SectionTitle
        title={t('companies.heatmap', { market: t(`ranking.market.${market}`) })}
        hint={asOf ? t('companies.heatmapHint', { date: asOf }) : t('companies.heatmapHintNoDate')}
      />
      {status === 'loading' ? (
        <Skeleton className="aspect-[3/2] w-full rounded-xl" />
      ) : status !== 'ready' ? (
        <p className="text-sm text-muted">{fallback}</p>
      ) : (
        <>
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl border border-border bg-background">
            {layout.map(({ item: sector, rect }) => (
              <SectorBlock key={sector.name || 'other'} sector={sector} rect={rect} minCap={minCap} />
            ))}
          </div>
          <Legend />
        </>
      )}
    </section>
  )
}

const pct = (value: number, of: number) => `${(value / of) * 100}%`

function SectorBlock({ sector, rect, minCap }: { sector: Sector; rect: Rect; minCap: number }) {
  // 板块标题占一条，公司块铺在下面
  const header = rect.h > 60 && rect.w > 80 ? 18 : 0
  const inner = { x: 0, y: header, w: rect.w, h: rect.h - header }
  const tiles = squarify(sector.items, (item) => Math.max(item.marketCap ?? 0, minCap), inner)
  const label = sectorName(sector.name)

  return (
    <div
      className="absolute border border-background"
      style={{ left: pct(rect.x, W), top: pct(rect.y, H), width: pct(rect.w, W), height: pct(rect.h, H) }}
    >
      {header ? (
        <div
          className="absolute inset-x-0 top-0 flex items-center justify-between gap-1 truncate px-1.5 text-[11px] font-medium text-muted"
          style={{ height: pct(header, rect.h) }}
        >
          <span className="truncate">{label}</span>
          <span className="num shrink-0">{formatPct(sector.change, true, 2)}</span>
        </div>
      ) : null}
      {tiles.map(({ item, rect: tile }) => (
        <Tile key={item.secid} item={item} rect={tile} parent={rect} sector={label} />
      ))}
    </div>
  )
}

// A 股代码是 6 位数字，看不出是哪家公司，方块上改写中文简称；美股写代码（AAPL 这类本身就好认）
const isCnCode = (code: string) => /^\d{6}$/.test(code)

/** 估算文字宽度：汉字按一个字号宽，字母数字约 0.62 个字号宽 */
function textWidth(text: string, px: number): number {
  let width = 0
  for (const ch of text) width += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? px : px * 0.62
  return width
}

function Tile({ item, rect, parent, sector }: { item: HeatItem; rect: Rect; parent: Rect; sector: string }) {
  const name = isEn() ? item.nameEn || item.name : item.name
  const cn = isCnCode(item.code)
  const label = cn ? item.name : item.code
  // 按逻辑尺寸决定字号：大块 16px、普通 10px、小块 8px；横排放不下时，中文名两字一行折行，再不行改竖排
  const big = rect.w > 110 && rect.h > 70
  const tiny = rect.w <= 34 || rect.h <= 18
  const px = big ? 16 : tiny ? 8 : 10
  const horizontal = rect.h > px + 3 && rect.w > textWidth(label, px) + 4
  const lines = Math.ceil([...label].length / 2)
  const wrapped = !horizontal && cn && rect.w > 8 * 2 + 3 && rect.h > lines * 8 * 1.15 + 3
  const vertical = !horizontal && !wrapped && rect.w > 10 && rect.h > textWidth(label, 8) + 4
  const showLabel = horizontal || wrapped || vertical
  const showChange = rect.w > 46 && rect.h > 34
  const title = `${name} (${item.code}) · ${sector}\n${formatPct(item.changePercent, true, 2)} · ${formatMoney(item.marketCap, null)}`
  const size = vertical || wrapped ? 'text-[8px]' : big ? 'text-base' : tiny ? 'text-[8px]' : 'text-[10px]'

  return (
    <Link
      to={`/c/${encodeURIComponent(item.secid)}`} {...NEW_TAB}
      title={title}
      aria-label={title}
      className={`absolute flex flex-col items-center justify-center overflow-hidden border border-background text-center leading-tight no-underline transition-[filter] hover:z-10 hover:brightness-110 hover:outline-2 hover:outline-foreground ${tileClass(item.changePercent)}`}
      style={{
        left: pct(rect.x, parent.w),
        top: pct(rect.y, parent.h),
        width: pct(rect.w, parent.w),
        height: pct(rect.h, parent.h),
      }}
    >
      {showLabel ? (
        <span
          className={`${cn ? '' : 'num'} font-semibold ${size} ${
            wrapped ? 'w-[2em] leading-[1.15] break-all' : vertical ? 'whitespace-nowrap [writing-mode:vertical-rl]' : 'whitespace-nowrap'
          }`}
        >
          {label}
        </span>
      ) : null}
      {showChange ? (
        <span className={`num opacity-90 ${big ? 'text-xs' : 'text-[9px]'}`}>
          {formatPct(item.changePercent, true, 2)}
        </span>
      ) : null}
    </Link>
  )
}

function Legend() {
  const steps = [-3, -2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25, 3]
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
      <span>{t('companies.heatmapLegend')}</span>
      <div className="flex items-center gap-0.5">
        {steps.map((step) => (
          <span
            key={step}
            className={`num grid h-5 w-10 place-items-center text-[10px] ${tileClass(step === 0 ? null : step / 100)}`}
          >
            {step > 0 ? '+' : ''}
            {step === 0 ? '0' : step}%
          </span>
        ))}
      </div>
    </div>
  )
}
