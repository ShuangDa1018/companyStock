import { Skeleton, Table } from '@heroui/react'
import { useMemo, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Company, Insight, Peer } from '../../../shared/types'
import { companyName } from '../../lib/english'
import { currencyName, formatAmount, formatMoney, formatMultiple, formatPct, formatYoY } from '../../lib/format'
import { isEn, t } from '../../lib/i18n'
import { usSymbolOf } from '../../lib/markets'
import { useInsight } from './Profile'
import { NEW_TAB } from '../../lib/openCompany'

const TABLE_ROWS = 12

type Tip = { x: number; y: number; peer: Peer } | null

/** 同行名称：英文模式下美股用 Nasdaq 英文名，没有时用代码；其余照旧 */
function peerName(peer: Peer): string {
  return isEn() && usSymbolOf(peer.secid) ? (peer.nameEn ?? peer.code) : peer.name
}

/** 行业名：Nasdaq 分类在 code 里带英文原名（nasdaq:Semiconductors），英文模式直接用 */
function boardName(board: NonNullable<Insight['board']>): string {
  if (isEn() && board.code.startsWith('nasdaq:')) return board.code.slice('nasdaq:'.length)
  return board.name
}

/** 估值段末尾的对手与行业位置：座次和市盈率溢价、定位图、同行表。 */
export function PeerSection({ company }: { company: Company }) {
  const { data: insight, loading, error } = useInsight(company)
  if (loading && !insight) return <Skeleton className="h-64 rounded-xl" />
  // 放在估值里，拿不到同行就整块不显示
  if (error || !insight || insight.peers.length < 2) return null
  return (
    <div className="space-y-5">
      <Intro company={company} insight={insight} />
      {insight.board?.code === 'rivals' ? (
        // 直接对手只有几家，散点图撑不起来；用对比矩阵逐项看差距
        <RivalBoard insight={insight} currency={company.currency} />
      ) : (
        <>
          {insight.fields.growth && insight.fields.margin ? (
            <PositionMap insight={insight} currency={company.currency} />
          ) : null}
          <PeerTable insight={insight} currency={company.currency} />
        </>
      )}
    </div>
  )
}

function Intro({ company, insight }: { company: Company; insight: Insight }) {
  const board = insight.board
  const parts: string[] = []
  if (board?.code === 'rivals') {
    const count = insight.peers.length - 1
    parts.push(
      board.generated
        ? t('company.peers.rivalsIntroAi', { count, date: board.generated })
        : t('company.peers.rivalsIntro', { count }),
    )
  } else if (board) {
    parts.push(
      board.broad
        ? t('company.peers.broadSector', { board: boardName(board) })
        : t('company.peers.peerSource', {
            source: board.source,
            board: boardName(board),
            peerTotal: insight.peerTotal ?? insight.peers.length,
            note: board.code.startsWith('nasdaq:') ? t('company.peers.nasdaqClassification') : '',
          }),
    )
  }
  if (insight.rank != null)
    parts.push(
      t('company.peers.ranksByMarketCap', { name: companyName(company), rank: insight.rank }),
    )
  const self = insight.peers.find((peer) => peer.self)
  const others = insight.peers.filter((peer) => !peer.self && peer.pe != null && peer.pe > 0)
  if (self?.pe != null && self.pe > 0 && others.length >= 3) {
    const sorted = others.map((peer) => peer.pe as number).sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const gap = self.pe / median - 1
    parts.push(
      Math.abs(gap) < 0.1
        ? t('company.peers.peNearMedian', { pe: self.pe.toFixed(1), median: median.toFixed(1) })
        : t('company.peers.peVsMedian', {
            pe: self.pe.toFixed(1),
            median: median.toFixed(1),
            direction: gap > 0 ? t('company.peers.pricier') : t('company.peers.cheaper'),
            gap: formatPct(Math.abs(gap), false, 0),
          }),
    )
  }
  return <p className="m-0 max-w-[72ch] text-sm leading-relaxed text-foreground/90">{parts.join('')}</p>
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
      <figcaption className="mb-1 text-sm font-medium">
        {t('company.peers.industryPositionGrowthProfitability')}
      </figcaption>
      <p className="m-0 mb-2 text-xs text-muted">
        {t('company.peers.xAxisRevenueGrowth')}
      </p>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={
            self
              ? t('company.peers.positionChartLabel', {
                  name: peerName(self),
                  revenueGrowth: formatPct(self.revenueGrowth, true),
                  netMargin: formatPct(self.netMargin),
                  medX: formatPct(model.medX, true),
                  medY: formatPct(model.medY),
                })
              : t('company.peers.peerPositionChart')
          }
          onPointerLeave={() => setTip(null)}
        >
          {model.yTicks.map((tick) => (
            <g key={`y${tick}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={sy(tick)} y2={sy(tick)} stroke="var(--separator)" />
              <text
                x={PAD.left - 6}
                y={sy(tick)}
                dy="0.32em"
                textAnchor="end"
                fontSize="11"
                fill="var(--muted)"
                className="num"
              >
                {formatPct(tick, false, 0)}
              </text>
            </g>
          ))}
          {model.xTicks.map((tick) => (
            <text
              key={`x${tick}`}
              x={sx(tick)}
              y={H - PAD.bottom + 16}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted)"
              className="num"
            >
              {formatPct(tick, true, 0)}
            </text>
          ))}
          <text x={(PAD.left + W - PAD.right) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {t('company.peers.revenueYoy')}
          </text>
          <text
            transform={`translate(12 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize="11"
            fill="var(--muted)"
          >
            {t('company.peers.netMargin')}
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
                    {peerName(peer)}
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
            <p className="m-0 mb-1 text-sm font-medium">{peerName(tip.peer)}</p>
            <TipRow label={t('company.peers.revenueYoy2')} value={formatPct(tip.peer.revenueGrowth, true)} />
            <TipRow label={t('company.peers.netMargin2')} value={formatPct(tip.peer.netMargin)} />
            <TipRow label={t('company.peers.marketCap2')} value={formatMoney(tip.peer.marketCap, currency)} />
            <TipRow label={t('company.peers.pE')} value={formatMultiple(tip.peer.pe)} />
            {outside(tip.peer) ? (
              <p className="m-0 mt-1 text-muted">
                {t('company.peers.valueOffChartDot')}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
      <ul className="m-0 mt-1 grid list-none grid-cols-2 gap-x-4 gap-y-0.5 p-0 text-[11px] text-muted sm:grid-cols-4">
        <li>{t('company.peers.topRightFastGrowth')}</li>
        <li>{t('company.peers.topLeftSlowGrowth')}</li>
        <li>{t('company.peers.bottomRightFastGrowth')}</li>
        <li>{t('company.peers.bottomLeftSlowGrowth')}</li>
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

type BoardCol = {
  key: string
  label: string
  value: (p: Peer) => number | null
  format: (v: number | null) => string
  /** 市盈率越低越便宜，名次按从低到高排 */
  lowFirst?: boolean
}

/**
 * 直接对手的对比矩阵：每项指标一列，格子里是数字加一根横条（按这一列的最大值归一），
 * 本公司那行高亮、表头写本公司在这一项的名次。负数（如营收下滑）画成红色短条。
 */
function RivalBoard({ insight, currency }: { insight: Insight; currency: string }) {
  const peers = insight.peers
  const { growth, margin, roe, revenue } = insight.fields
  const money = isEn() ? currency : currencyName(currency) || currency
  const cols: BoardCol[] = [
    { key: 'cap', label: t('company.peers.marketCapIn', { currency: money }), value: (p) => p.marketCap, format: formatAmount },
    ...(revenue ? [{ key: 'rev', label: t('company.peers.annualRevenue'), value: (p: Peer) => p.revenue, format: formatAmount }] : []),
    ...(growth ? [{ key: 'g', label: t('company.peers.revenueYoy2'), value: (p: Peer) => p.revenueGrowth, format: formatYoY }] : []),
    ...(margin ? [{ key: 'm', label: t('company.peers.netMargin2'), value: (p: Peer) => p.netMargin, format: formatPct }] : []),
    ...(roe ? [{ key: 'roe', label: t('company.peers.roe'), value: (p: Peer) => p.roe, format: formatPct }] : []),
    {
      key: 'pe',
      label: t('company.peers.pE'),
      value: (p) => (p.pe != null && p.pe > 0 ? p.pe : null),
      format: formatMultiple,
      lowFirst: true,
    },
  ]
  const stats = cols.map((col) => {
    const values = peers.map(col.value).filter((v): v is number => v != null && Number.isFinite(v))
    // 轴长取最大值，但不超过中位数的 3 倍：一家极端值（如 900 倍市盈率）不该把其余全压扁，超出的标“›”
    const abs = values.map(Math.abs).sort((a, b) => a - b)
    const mid = abs.length ? abs[Math.floor(abs.length / 2)] : 0
    const max = Math.min(Math.max(...abs, 0), mid > 0 ? mid * 3 : Infinity)
    const self = peers.find((p) => p.self)
    const mine = self ? col.value(self) : null
    const sorted = [...values].sort((a, b) => (col.lowFirst ? a - b : b - a))
    const rank = mine == null ? null : sorted.indexOf(mine) + 1
    return { max, rank, total: values.length }
  })
  const template = { gridTemplateColumns: `minmax(11rem,1.5fr) repeat(${cols.length}, minmax(5.5rem,1fr))` }
  return (
    <div>
      <p className="m-0 mb-2 text-sm font-medium">{t('company.peers.rivalComparison')}</p>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid items-end gap-x-4 border-b border-separator px-3 pb-2" style={template}>
            <span className="text-xs text-muted">{t('company.peers.company')}</span>
            {cols.map((col, i) => (
              <div key={col.key} className="text-xs">
                <div className="text-muted">{col.label}</div>
                {stats[i].rank ? (
                  <div className="num mt-0.5 font-medium text-accent">
                    {col.lowFirst
                      ? t('company.peers.cheapRank', { rank: stats[i].rank!, total: stats[i].total })
                      : t('company.peers.rankOf', { rank: stats[i].rank!, total: stats[i].total })}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {peers.map((peer) => (
            <div
              key={peer.secid}
              className={`grid items-center gap-x-4 border-b border-separator px-3 py-2.5 last:border-0 ${peer.self ? 'rounded-lg bg-accent/8' : ''}`}
              style={template}
            >
              <div className="min-w-0">
                <Link
                  to={`/c/${peer.secid}`}
                  {...NEW_TAB}
                  className={`block truncate text-sm no-underline hover:text-link ${peer.self ? 'font-semibold text-foreground' : 'text-foreground'}`}
                >
                  {peerName(peer)}
                </Link>
                {peer.rivalry ? (
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">{isEn() ? peer.rivalry.en : peer.rivalry.zh}</span>
                ) : null}
              </div>
              {cols.map((col, i) => {
                const v = col.value(peer)
                const over = v != null && Math.abs(v) > stats[i].max
                const width = v != null && stats[i].max > 0 ? Math.max((Math.min(Math.abs(v), stats[i].max) / stats[i].max) * 100, 2) : 0
                const bar = v != null && v < 0 ? 'bg-down' : peer.self ? 'bg-accent' : 'bg-muted/45'
                return (
                  <div key={col.key}>
                    <div className={`num text-sm ${peer.self ? 'font-semibold' : ''}`}>
                      {col.format(v)}
                      {over ? <span className="text-muted"> ›</span> : null}
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-tertiary">
                      {width ? <div className={`animate-grow-x h-1.5 rounded-full ${bar}`} style={{ width: `${width}%` }} /> : null}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="m-0 mt-2 text-[11px] text-muted">{t('company.peers.boardNote')}</p>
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
      label: t('company.peers.marketCapIn', { currency: isEn() ? currency : currencyName(currency) || currency }),
      value: (p: Peer) => formatAmount(p.marketCap),
    },
    { key: 'pe', label: t('company.peers.pE'), value: (p: Peer) => formatMultiple(p.pe) },
    // 美股同行数据源不给市净率，整列为空时不显示
    ...(rows.some((p) => p.pb != null)
      ? [{ key: 'pb', label: t('company.peers.pB'), value: (p: Peer) => formatMultiple(p.pb) }]
      : []),
    ...(growth
      ? [{ key: 'g', label: t('company.peers.revenueYoy2'), value: (p: Peer) => formatYoY(p.revenueGrowth) }]
      : []),
    ...(margin ? [{ key: 'm', label: t('company.peers.netMargin2'), value: (p: Peer) => formatPct(p.netMargin) }] : []),
    ...(roe ? [{ key: 'roe', label: t('company.peers.roe'), value: (p: Peer) => formatPct(p.roe) }] : []),
  ]
  return (
    <div>
      <p className="m-0 mb-2 text-sm font-medium">
        {insight.board?.code === 'rivals' ? t('company.peers.rivalComparison') : t('company.peers.peerComparison')}
      </p>
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label={t('company.peers.peerComparison')} className="w-full min-w-[520px]">
            <Table.Header>
              <Table.Column isRowHeader>{t('company.peers.company')}</Table.Column>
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
                      to={`/c/${peer.secid}`} {...NEW_TAB}
                      className={`no-underline hover:text-link ${peer.self ? 'font-semibold text-foreground' : 'text-foreground'}`}
                    >
                      {peerName(peer)}
                    </Link>
                    {peer.rivalry ? (
                      <span className="mt-0.5 block max-w-64 text-[11px] leading-snug text-muted">
                        {isEn() ? peer.rivalry.en : peer.rivalry.zh}
                      </span>
                    ) : null}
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
      {roe ? (
        <p className="m-0 mt-2 text-[11px] text-muted">
          {t('company.peers.roeAnnualizedPartialYear')}
        </p>
      ) : null}
    </div>
  )
}
