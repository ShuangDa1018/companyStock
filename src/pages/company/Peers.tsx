import { Skeleton, Table } from '@heroui/react'
import { useMemo, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Company, Insight, Peer } from '../../../shared/types'
import { currencyName, formatAmount, formatMoney, formatMultiple, formatPct, formatYoY } from '../../lib/format'
import { useInsight } from './Profile'

const RANK_ROWS = 8
const TABLE_ROWS = 12

type Tip = { x: number; y: number; peer: Peer } | null

/** 对手与行业位置：市值座次、定位图、同行表。 */
export function PeerSection({ company }: { company: Company }) {
  const { data: insight, loading, error } = useInsight(company)
  if (loading && !insight) return <Skeleton className="h-64 rounded-xl" />
  if (error || !insight || insight.peers.length < 2) {
    return <p className="m-0 text-sm text-muted">没有拿到这家公司的同行数据。</p>
  }
  return (
    <div className="space-y-5">
      <Intro company={company} insight={insight} />
      <RankBars insight={insight} currency={company.currency} />
      {insight.fields.growth && insight.fields.margin ? (
        <PositionMap insight={insight} currency={company.currency} />
      ) : null}
      <PeerTable insight={insight} currency={company.currency} />
    </div>
  )
}

function Intro({ company, insight }: { company: Company; insight: Insight }) {
  const board = insight.board
  const parts: string[] = []
  if (board) {
    parts.push(
      board.broad
        ? `美股数据源只有大类板块。下面是「${board.name}」板块里市值靠前的公司，不全是直接对手，适合看体量和估值的相对位置。`
        : `同行按${board.source}取「${board.name}」，共 ${insight.peerTotal ?? insight.peers.length} 家。`,
    )
  }
  if (insight.rank != null) parts.push(`${company.name}的市值排第 ${insight.rank}。`)
  const self = insight.peers.find((peer) => peer.self)
  const others = insight.peers.filter((peer) => !peer.self && peer.pe != null && peer.pe > 0)
  if (self?.pe != null && self.pe > 0 && others.length >= 3) {
    const sorted = others.map((peer) => peer.pe as number).sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const gap = self.pe / median - 1
    parts.push(
      Math.abs(gap) < 0.1
        ? `滚动市盈率 ${self.pe.toFixed(1)} 倍，和盈利同行的中位数 ${median.toFixed(1)} 倍差不多。`
        : `滚动市盈率 ${self.pe.toFixed(1)} 倍，比盈利同行的中位数 ${median.toFixed(1)} 倍${gap > 0 ? '贵' : '便宜'} ${formatPct(Math.abs(gap), false, 0)}。`,
    )
  }
  return <p className="m-0 max-w-[72ch] text-sm leading-relaxed text-foreground/90">{parts.join('')}</p>
}

/** 市值座次：前 8 家 + 自己（不在前 8 时追加在末尾并标出名次）。 */
function RankBars({ insight, currency }: { insight: Insight; currency: string }) {
  const rows = useMemo(() => {
    const ranked = insight.peers.filter((peer) => peer.marketCap != null)
    const top = ranked.slice(0, RANK_ROWS)
    const selfIndex = ranked.findIndex((peer) => peer.self)
    const extra = selfIndex >= RANK_ROWS ? [{ peer: ranked[selfIndex], rank: insight.rank ?? selfIndex + 1 }] : []
    return { top: top.map((peer, i) => ({ peer, rank: i + 1 })), extra }
  }, [insight])
  const max = rows.top[0]?.peer.marketCap ?? 1

  const Row = ({ peer, rank }: { peer: Peer; rank: number }) => (
    <li className="grid grid-cols-[1.5rem_minmax(5rem,8rem)_1fr_auto] items-center gap-2 py-1">
      <span className="num text-right text-xs text-muted">{rank}</span>
      <Link
        to={`/c/${peer.secid}`}
        className={`truncate text-sm no-underline hover:text-link ${peer.self ? 'font-semibold text-foreground' : 'text-foreground/85'}`}
      >
        {peer.name}
      </Link>
      <div className="h-3" title={`${peer.name} 市值 ${formatMoney(peer.marketCap, currency)}`}>
        <div
          className="h-3 rounded-r"
          style={{
            width: `${Math.max(1, ((peer.marketCap ?? 0) / max) * 100)}%`,
            background: peer.self ? 'var(--accent)' : 'color-mix(in oklab, var(--muted) 45%, transparent)',
          }}
        />
      </div>
      <span className="num w-24 text-right text-xs whitespace-nowrap text-muted">{formatAmount(peer.marketCap)}</span>
    </li>
  )

  return (
    <figure className="m-0">
      <figcaption className="mb-2 flex items-baseline justify-between text-sm font-medium">
        <span>市值座次</span>
        <span className="text-[11px] font-normal text-muted">单位：{currencyName(currency) || currency}</span>
      </figcaption>
      <ol className="m-0 list-none p-0">
        {rows.top.map((row) => (
          <Row key={row.peer.secid} {...row} />
        ))}
        {rows.extra.length ? (
          <>
            <li aria-hidden className="py-0.5 pl-8 text-xs text-muted">
              ⋯
            </li>
            {rows.extra.map((row) => (
              <Row key={row.peer.secid} {...row} />
            ))}
          </>
        ) : null}
      </ol>
    </figure>
  )
}

const W = 640
const H = 340
const PAD = { top: 16, right: 16, bottom: 40, left: 48 }

function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b)
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1
  const step0 = span / count
  const mag = 10 ** Math.floor(Math.log10(step0))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0
  const ticks: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks
}

/**
 * 定位图：横轴营收增速，纵轴净利率，点的大小是市值。
 * 虚线是同行中位数，切出四个象限。极端值压到边缘并用空心点标出。
 */
function PositionMap({ insight, currency }: { insight: Insight; currency: string }) {
  const [tip, setTip] = useState<Tip>(null)
  const points = insight.peers.filter((peer) => peer.revenueGrowth != null && peer.netMargin != null)
  const self = points.find((peer) => peer.self)
  const model = useMemo(() => {
    if (points.length < 4) return null
    const xs = points.map((peer) => peer.revenueGrowth as number)
    const ys = points.map((peer) => peer.netMargin as number)
    // 去掉两端 5% 的极端值定坐标范围，再把自己包进去
    let x0 = quantile(xs, 0.05)
    let x1 = quantile(xs, 0.95)
    let y0 = quantile(ys, 0.05)
    let y1 = quantile(ys, 0.95)
    if (self) {
      x0 = Math.min(x0, self.revenueGrowth as number)
      x1 = Math.max(x1, self.revenueGrowth as number)
      y0 = Math.min(y0, self.netMargin as number)
      y1 = Math.max(y1, self.netMargin as number)
    }
    const padX = (x1 - x0 || 0.1) * 0.08
    const padY = (y1 - y0 || 0.1) * 0.08
    x0 -= padX
    x1 += padX
    y0 = Math.min(y0 - padY, 0)
    y1 += padY
    const sx = (v: number) => PAD.left + ((Math.min(Math.max(v, x0), x1) - x0) / (x1 - x0)) * (W - PAD.left - PAD.right)
    const sy = (v: number) =>
      H - PAD.bottom - ((Math.min(Math.max(v, y0), y1) - y0) / (y1 - y0)) * (H - PAD.top - PAD.bottom)
    const maxCap = Math.max(...points.map((peer) => peer.marketCap ?? 0)) || 1
    const radius = (cap: number | null) => 4 + Math.sqrt((cap ?? 0) / maxCap) * 18
    const labelled = new Set(
      [...points]
        .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
        .slice(0, 4)
        .map((peer) => peer.secid),
    )
    return {
      x0,
      x1,
      y0,
      y1,
      sx,
      sy,
      radius,
      labelled,
      medX: quantile(xs, 0.5),
      medY: quantile(ys, 0.5),
      xTicks: niceTicks(x0, x1),
      yTicks: niceTicks(y0, y1),
    }
  }, [points, self])
  if (!model) return null
  const { sx, sy, radius } = model
  const outside = (peer: Peer) => {
    const x = peer.revenueGrowth as number
    const y = peer.netMargin as number
    return x < model.x0 || x > model.x1 || y < model.y0 || y > model.y1
  }
  // 大点先画，小点在上面，避免被盖住
  const ordered = [...points]
    .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
    .sort((a, b) => Number(a.self) - Number(b.self))
  const move = (event: PointerEvent<SVGElement>, peer: Peer) => {
    const box = (event.currentTarget.ownerSVGElement ?? (event.currentTarget as SVGSVGElement)).getBoundingClientRect()
    setTip({ x: event.clientX - box.left, y: event.clientY - box.top, peer })
  }

  return (
    <figure className="m-0">
      <figcaption className="mb-1 text-sm font-medium">行业定位：增长 × 赚钱能力</figcaption>
      <p className="m-0 mb-2 text-xs text-muted">
        横轴营收同比，纵轴净利率，圆越大市值越高；虚线是同行中位数。口径为各家最新报告期。
      </p>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={
            self
              ? `定位图：${self.name}营收同比 ${formatPct(self.revenueGrowth, true)}，净利率 ${formatPct(self.netMargin)}；同行中位数分别为 ${formatPct(model.medX, true)} 和 ${formatPct(model.medY)}。`
              : '同行定位图'
          }
          onPointerLeave={() => setTip(null)}
        >
          {model.yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} stroke="var(--separator)" />
              <text
                x={PAD.left - 6}
                y={sy(t)}
                dy="0.32em"
                textAnchor="end"
                fontSize="11"
                fill="var(--muted)"
                className="num"
              >
                {formatPct(t, false, 0)}
              </text>
            </g>
          ))}
          {model.xTicks.map((t) => (
            <text
              key={`x${t}`}
              x={sx(t)}
              y={H - PAD.bottom + 16}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted)"
              className="num"
            >
              {formatPct(t, true, 0)}
            </text>
          ))}
          <text x={(PAD.left + W - PAD.right) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">
            营收同比 →
          </text>
          <text
            transform={`translate(12 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize="11"
            fill="var(--muted)"
          >
            净利率 →
          </text>
          <line
            x1={sx(model.medX)}
            x2={sx(model.medX)}
            y1={PAD.top}
            y2={H - PAD.bottom}
            stroke="var(--muted)"
            strokeDasharray="4 4"
            opacity={0.6}
          />
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={sy(model.medY)}
            y2={sy(model.medY)}
            stroke="var(--muted)"
            strokeDasharray="4 4"
            opacity={0.6}
          />
          {ordered.map((peer) => {
            const cx = sx(peer.revenueGrowth as number)
            const cy = sy(peer.netMargin as number)
            const r = radius(peer.marketCap)
            const off = outside(peer)
            const color = peer.self ? 'var(--accent)' : 'var(--muted)'
            return (
              <g key={peer.secid}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={off ? 'none' : color}
                  fillOpacity={peer.self ? 0.9 : 0.35}
                  stroke={off ? color : 'var(--surface)'}
                  strokeWidth={2}
                  strokeDasharray={off ? '3 2' : undefined}
                />
                {/* 命中区域比点大，小点也好指 */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={Math.max(r, 12)}
                  fill="transparent"
                  onPointerMove={(event) => move(event, peer)}
                  onPointerDown={(event) => move(event, peer)}
                />
                {peer.self || model.labelled.has(peer.secid) ? (
                  <text
                    x={cx}
                    y={cy - r - 4}
                    textAnchor="middle"
                    fontSize={peer.self ? 12 : 11}
                    fontWeight={peer.self ? 600 : 400}
                    fill={peer.self ? 'var(--foreground)' : 'var(--muted)'}
                    pointerEvents="none"
                    paintOrder="stroke"
                    stroke="var(--surface)"
                    strokeWidth={3}
                  >
                    {peer.name}
                  </text>
                ) : null}
              </g>
            )
          })}
        </svg>
        {tip ? (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 min-w-40 rounded-lg border border-border bg-overlay px-3 py-2 text-xs shadow-lg"
            style={{
              left: `${tip.x + 12}px`,
              top: `${tip.y + 12}px`,
              transform: tip.x > 360 ? 'translateX(calc(-100% - 24px))' : undefined,
            }}
          >
            <p className="m-0 mb-1 text-sm font-medium">{tip.peer.name}</p>
            <TipRow label="营收同比" value={formatPct(tip.peer.revenueGrowth, true)} />
            <TipRow label="净利率" value={formatPct(tip.peer.netMargin)} />
            <TipRow label="市值" value={formatMoney(tip.peer.marketCap, currency)} />
            <TipRow label="市盈率" value={formatMultiple(tip.peer.pe)} />
            {outside(tip.peer) ? <p className="m-0 mt-1 text-muted">数值超出坐标范围，点压在边缘</p> : null}
          </div>
        ) : null}
      </div>
      <ul className="m-0 mt-1 grid list-none grid-cols-2 gap-x-4 gap-y-0.5 p-0 text-[11px] text-muted sm:grid-cols-4">
        <li>↗ 右上：增长快、利润厚</li>
        <li>↖ 左上：增长慢、利润厚</li>
        <li>↘ 右下：增长快、利润薄</li>
        <li>↙ 左下：增长慢、利润薄</li>
      </ul>
    </figure>
  )
}

function TipRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{label}</span>
      <span className="num">{value}</span>
    </div>
  )
}

function PeerTable({ insight, currency }: { insight: Insight; currency: string }) {
  const rows = useMemo(() => {
    const top = insight.peers.slice(0, TABLE_ROWS)
    const self = insight.peers.find((peer) => peer.self)
    return self && !top.includes(self) ? [...top, self] : top
  }, [insight])
  const { growth, margin, roe } = insight.fields
  const cols = [
    {
      key: 'cap',
      label: `市值（${currencyName(currency) || currency}）`,
      value: (p: Peer) => formatAmount(p.marketCap),
    },
    { key: 'pe', label: '市盈率', value: (p: Peer) => (p.pe != null && p.pe < 0 ? '亏损' : formatMultiple(p.pe)) },
    // 美股同行数据源不给市净率，整列为空时不显示
    ...(rows.some((p) => p.pb != null)
      ? [{ key: 'pb', label: '市净率', value: (p: Peer) => formatMultiple(p.pb) }]
      : []),
    ...(growth ? [{ key: 'g', label: '营收同比', value: (p: Peer) => formatYoY(p.revenueGrowth) }] : []),
    ...(margin ? [{ key: 'm', label: '净利率', value: (p: Peer) => formatPct(p.netMargin) }] : []),
    ...(roe ? [{ key: 'roe', label: '净资产收益率', value: (p: Peer) => formatPct(p.roe) }] : []),
  ]
  return (
    <div>
      <p className="m-0 mb-2 text-sm font-medium">同行对比</p>
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label="同行对比" className="w-full min-w-[520px]">
            <Table.Header>
              <Table.Column isRowHeader>公司</Table.Column>
              {cols.map((col) => (
                <Table.Column key={col.key} className="text-right">
                  {col.label}
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body>
              {rows.map((peer) => (
                <Table.Row key={peer.secid} className={peer.self ? 'bg-accent/8' : undefined}>
                  <Table.Cell>
                    <Link
                      to={`/c/${peer.secid}`}
                      className={`no-underline hover:text-link ${peer.self ? 'font-semibold text-foreground' : 'text-foreground'}`}
                    >
                      {peer.name}
                    </Link>
                  </Table.Cell>
                  {cols.map((col) => (
                    <Table.Cell key={col.key} className="num text-right">
                      {col.value(peer)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      {roe ? <p className="m-0 mt-2 text-[11px] text-muted">净资产收益率已按报告期年化。市盈率为滚动口径。</p> : null}
    </div>
  )
}

export type PeerMedians = {
  pe: number | null
  revenueGrowth: number | null
  netMargin: number | null
  roe: number | null
  /** 参与计算的同行家数 */
  count: number
}

function median(values: (number | null)[]): number | null {
  const list = values.filter((value): value is number => value != null && Number.isFinite(value)).sort((a, b) => a - b)
  if (list.length < 3) return null
  const mid = Math.floor(list.length / 2)
  return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2
}

/** 同行中位数（不含自己；市盈率只算盈利的公司）。拿不到同行时返回 null。 */
export function usePeerMedians(company: Company): PeerMedians | null {
  const { data } = useInsight(company)
  return useMemo(() => {
    const others = data?.peers.filter((peer) => !peer.self) ?? []
    if (others.length < 3) return null
    return {
      pe: median(others.map((peer) => (peer.pe != null && peer.pe > 0 ? peer.pe : null))),
      revenueGrowth: median(others.map((peer) => peer.revenueGrowth)),
      netMargin: median(others.map((peer) => peer.netMargin)),
      roe: median(others.map((peer) => peer.roe)),
      count: others.length,
    }
  }, [data])
}

/**
 * 估值段：市盈率和同行放在一起比。自己、同行中位数、市值最大的几家。
 * 极端高的市盈率压到轴尾并标“›”，避免一家把其余全挤扁。
 */
export function PeerPeBars({ company }: { company: Company }) {
  const { data } = useInsight(company)
  const medians = usePeerMedians(company)
  if (!data || !medians?.pe || company.pe == null) return null
  // 亏损或没有市盈率的同行画不出柱，只计数不占行
  const others = data.peers.filter((peer) => !peer.self).slice(0, 8)
  const priced = others.filter((peer) => peer.pe != null && peer.pe > 0)
  const skipped = others.length - priced.length
  const rows: { key: string; name: string; pe: number | null; kind: 'self' | 'median' | 'peer'; secid?: string }[] = [
    { key: 'self', name: company.name, pe: company.pe, kind: 'self' },
    { key: 'median', name: `同行中位（${medians.count} 家）`, pe: medians.pe, kind: 'median' },
    ...priced
      .slice(0, 5)
      .map((peer) => ({ key: peer.secid, name: peer.name, pe: peer.pe, kind: 'peer' as const, secid: peer.secid })),
  ]
  const positive = rows.map((row) => row.pe).filter((pe): pe is number => pe != null && pe > 0)
  const limit = Math.min(Math.max(...positive), medians.pe * 3)
  return (
    <figure className="m-0 mt-4">
      <figcaption className="mb-2 text-sm font-medium">市盈率和同行比</figcaption>
      <ul className="m-0 list-none p-0">
        {rows.map((row) => {
          const pe = row.pe
          const over = pe != null && pe > limit
          const width = pe != null && pe > 0 ? (Math.min(pe, limit) / limit) * 100 : 0
          const color =
            row.kind === 'self'
              ? 'var(--accent)'
              : row.kind === 'median'
                ? 'color-mix(in oklab, var(--foreground) 55%, transparent)'
                : 'color-mix(in oklab, var(--muted) 45%, transparent)'
          return (
            <li key={row.key} className="grid grid-cols-[minmax(5rem,9rem)_1fr_4.5rem] items-center gap-2 py-1">
              {row.secid ? (
                <Link
                  to={`/c/${row.secid}`}
                  className="truncate text-sm text-foreground/85 no-underline hover:text-link"
                >
                  {row.name}
                </Link>
              ) : (
                <span className={`truncate text-sm ${row.kind === 'self' ? 'font-semibold' : ''}`}>{row.name}</span>
              )}
              <div className="h-3">
                {width ? (
                  <div className="h-3 rounded-r" style={{ width: `${Math.max(width, 1)}%`, background: color }} />
                ) : null}
              </div>
              <span className="num text-right text-xs text-muted">
                {pe != null && pe < 0 ? '亏损' : formatMultiple(pe)}
                {over ? ' ›' : ''}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="m-0 mt-1 text-[11px] text-muted">
        滚动市盈率，按市值列前几家同行{skipped > 0 ? `，其中 ${skipped} 家亏损或无数据未列出` : ''}。超过中位数 3
        倍的柱压在轴尾并标 ›。
      </p>
    </figure>
  )
}

/** 盈利段：和同行中位数逐项对比（只有 A 股同行带这些字段）。 */
export function PeerCompare({ company }: { company: Company }) {
  const medians = usePeerMedians(company)
  if (!medians) return null
  const rows = [
    { label: '营收同比', self: company.revenueGrowth, peer: medians.revenueGrowth, signed: true },
    { label: '净利率', self: company.netMargin, peer: medians.netMargin, signed: false },
    { label: '净资产收益率', self: company.roe, peer: medians.roe, signed: false },
  ].filter((row) => row.self != null && row.peer != null)
  if (!rows.length) return null
  return (
    <div className="mt-4 rounded-lg bg-surface-secondary p-3">
      <p className="m-0 mb-2 text-xs text-muted">和同行中位数比（{medians.count} 家）</p>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
        {rows.map((row) => {
          const diff = (row.self as number) - (row.peer as number)
          const better = diff >= 0
          return (
            <li key={row.label}>
              <p className="m-0 text-xs text-muted">{row.label}</p>
              <p className="num m-0 mt-0.5 text-sm">
                <b className="font-medium">{formatPct(row.self, row.signed)}</b>
                <span className="text-muted"> vs {formatPct(row.peer, row.signed)}</span>
              </p>
              <p className={`m-0 text-[11px] ${better ? 'text-success' : 'text-warning'}`}>
                {better ? '高于' : '低于'}同行 {(Math.abs(diff) * 100).toFixed(1)} 个百分点
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
