import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Bar } from '../../shared/types'
import { formatPrice } from '../lib/format'
import { t } from '../lib/i18n'

export type ChartMode = 'area' | 'candle'

export const RANGES = [
  { id: '1mo', label: () => t('priceChart.1m') },
  { id: '3mo', label: () => t('priceChart.3m') },
  { id: '6mo', label: () => t('priceChart.6m') },
  { id: '1y', label: () => t('priceChart.1y') },
  { id: '2y', label: () => t('priceChart.2y') },
  { id: 'max', label: () => t('priceChart.all') },
] as const

type Props = {
  bars: Bar[]
  currency: string
  mode: ChartMode
  height?: number
}

const PAD = { l: 0, r: 64, t: 12, b: 26 }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver((entries) => setWidth(Math.floor(entries[0].contentRect.width)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

function niceStep(span: number, count: number): number {
  const raw = span / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const unit = raw / pow
  const nice = unit < 1.5 ? 1 : unit < 3 ? 2 : unit < 7 ? 5 : 10
  return nice * pow
}

function axisPrice(value: number): string {
  if (Math.abs(value) >= 1000) return value.toFixed(0)
  if (Math.abs(value) >= 100) return value.toFixed(1)
  return value.toFixed(2)
}

function axisDate(date: string, span: number): string {
  return span > 400 ? date.slice(0, 7) : date.slice(5)
}

export function PriceChart({ bars, currency, mode, height = 340 }: Props) {
  const gradientId = useId()
  const [wrapRef, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const model = useMemo(() => {
    if (bars.length < 2 || width < 120) return null
    const w = width
    const h = height
    const innerW = w - PAD.l - PAD.r
    const innerH = h - PAD.t - PAD.b
    let min = Math.min(...bars.map((bar) => (mode === 'candle' ? bar.low : bar.close)))
    let max = Math.max(...bars.map((bar) => (mode === 'candle' ? bar.high : bar.close)))
    if (min === max) {
      min -= 1
      max += 1
    }
    const pad = (max - min) * 0.08
    min -= pad
    max += pad
    const step = innerW / bars.length
    const xAt = (index: number) => PAD.l + step * (index + 0.5)
    const yAt = (price: number) => PAD.t + ((max - price) / (max - min)) * innerH
    const priceAt = (y: number) => max - ((y - PAD.t) / innerH) * (max - min)

    const line = bars.map((bar, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(bar.close).toFixed(1)}`).join('')
    const area = `${line}L${xAt(bars.length - 1).toFixed(1)},${PAD.t + innerH}L${xAt(0).toFixed(1)},${PAD.t + innerH}Z`

    const tick = niceStep(max - min, Math.max(3, Math.round(innerH / 60)))
    const yTicks: number[] = []
    for (let v = Math.ceil(min / tick) * tick; v <= max; v += tick) yTicks.push(v)

    const xCount = Math.max(2, Math.floor(innerW / 110))
    const xTicks = Array.from({ length: xCount }, (_, i) => Math.round(((bars.length - 1) * (i + 0.5)) / xCount))

    return { w, h, innerW, innerH, step, xAt, yAt, priceAt, line, area, yTicks, xTicks }
  }, [bars, width, height, mode])

  if (bars.length < 2) {
    return (
      <p className="m-0 py-16 text-center text-sm text-muted">
        {t('priceChart.noDailyDataPeriod')}
      </p>
    )
  }

  const first = bars[0].close
  const lastBar = bars[bars.length - 1]
  const index = hover ?? bars.length - 1
  const bar = bars[index]
  const prev = index > 0 ? bars[index - 1].close : bar.open
  const rising = lastBar.close >= first
  const lineColor = rising ? 'var(--up)' : 'var(--down)'
  const rangeChange = ((lastBar.close - first) / first) * 100
  const dayChange = prev ? ((bar.close - prev) / prev) * 100 : 0

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!model) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left - PAD.l
    const i = Math.floor(x / model.step)
    setHover(Math.max(0, Math.min(bars.length - 1, i)))
  }

  return (
    <figure className="m-0">
      {/* OHLC 读数（TradingView 左上角那行） */}
      <div className="num mb-2 flex min-h-6 flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
        <span className="text-muted">{bar.date}</span>
        <span>
          <span className="text-muted">{t('priceChart.o')}</span> {axisPrice(bar.open)}
        </span>
        <span>
          <span className="text-muted">{t('priceChart.h')}</span> {axisPrice(bar.high)}
        </span>
        <span>
          <span className="text-muted">{t('priceChart.l')}</span> {axisPrice(bar.low)}
        </span>
        <span>
          <span className="text-muted">{t('priceChart.c')}</span>{' '}
          <span className={dayChange >= 0 ? 'text-up' : 'text-down'}>{axisPrice(bar.close)}</span>
        </span>
        <span className={dayChange >= 0 ? 'text-up' : 'text-down'}>
          {dayChange >= 0 ? '+' : ''}
          {dayChange.toFixed(2)}%
        </span>
        <span className="ml-auto text-muted">
          {t('priceChart.range')}{' '}
          <span className={rising ? 'text-up' : 'text-down'}>
            {rangeChange >= 0 ? '+' : ''}
            {rangeChange.toFixed(2)}%
          </span>
        </span>
      </div>

      <div ref={wrapRef} className="relative w-full" style={{ height }}>
        {model ? (
          <svg
            width={model.w}
            height={model.h}
            className="block touch-pan-y select-none"
            role="img"
            aria-label={t('priceChart.priceChartChangeLast', { date: bars[0].date, date2: lastBar.date, value: rangeChange.toFixed(1), close: formatPrice(lastBar.close, currency) })}
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* 网格 */}
            {model.yTicks.map((v) => (
              <line
                key={`y${v}`}
                x1={PAD.l}
                x2={PAD.l + model.innerW}
                y1={model.yAt(v)}
                y2={model.yAt(v)}
                stroke="var(--separator)"
              />
            ))}
            {model.xTicks.map((i) => (
              <line
                key={`x${i}`}
                x1={model.xAt(i)}
                x2={model.xAt(i)}
                y1={PAD.t}
                y2={PAD.t + model.innerH}
                stroke="var(--separator)"
              />
            ))}

            {mode === 'area' ? (
              <>
                <path d={model.area} fill={`url(#${gradientId})`} />
                <path d={model.line} fill="none" stroke={lineColor} strokeWidth="1.75" strokeLinejoin="round" />
              </>
            ) : (
              <g>
                {bars.map((b, i) => {
                  const up = b.close >= b.open
                  const color = up ? 'var(--up)' : 'var(--down)'
                  const x = model.xAt(i)
                  const bodyW = Math.max(1, model.step * 0.7)
                  const top = model.yAt(Math.max(b.open, b.close))
                  const bottom = model.yAt(Math.min(b.open, b.close))
                  return (
                    <g key={b.date}>
                      <line x1={x} x2={x} y1={model.yAt(b.high)} y2={model.yAt(b.low)} stroke={color} />
                      <rect x={x - bodyW / 2} y={top} width={bodyW} height={Math.max(1, bottom - top)} fill={color} />
                    </g>
                  )
                })}
              </g>
            )}

            {/* 坐标轴 */}
            <line
              x1={PAD.l + model.innerW}
              x2={PAD.l + model.innerW}
              y1={PAD.t}
              y2={PAD.t + model.innerH}
              stroke="var(--border)"
            />
            <line
              x1={PAD.l}
              x2={PAD.l + model.innerW}
              y1={PAD.t + model.innerH}
              y2={PAD.t + model.innerH}
              stroke="var(--border)"
            />
            {model.yTicks.map((v) => (
              <text
                key={`yl${v}`}
                x={model.w - 8}
                y={model.yAt(v) + 4}
                textAnchor="end"
                className="num fill-muted text-[11px]"
              >
                {axisPrice(v)}
              </text>
            ))}
            {model.xTicks.map((i) => (
              <text
                key={`xl${i}`}
                x={model.xAt(i)}
                y={model.h - 8}
                textAnchor="middle"
                className="num fill-muted text-[11px]"
              >
                {axisDate(bars[i].date, bars.length)}
              </text>
            ))}

            {/* 最新价标签 */}
            <line
              x1={PAD.l}
              x2={PAD.l + model.innerW}
              y1={model.yAt(lastBar.close)}
              y2={model.yAt(lastBar.close)}
              stroke={lineColor}
              strokeDasharray="2 3"
              opacity="0.7"
            />
            <AxisTag
              x={PAD.l + model.innerW}
              y={model.yAt(lastBar.close)}
              fill={lineColor}
              text={axisPrice(lastBar.close)}
            />

            {/* 十字光标 */}
            {hover != null ? (
              <g pointerEvents="none">
                <line
                  x1={model.xAt(hover)}
                  x2={model.xAt(hover)}
                  y1={PAD.t}
                  y2={PAD.t + model.innerH}
                  stroke="var(--muted)"
                  strokeDasharray="4 4"
                />
                <line
                  x1={PAD.l}
                  x2={PAD.l + model.innerW}
                  y1={model.yAt(bar.close)}
                  y2={model.yAt(bar.close)}
                  stroke="var(--muted)"
                  strokeDasharray="4 4"
                />
                {mode === 'area' ? (
                  <circle
                    cx={model.xAt(hover)}
                    cy={model.yAt(bar.close)}
                    r="4"
                    fill={lineColor}
                    stroke="var(--surface)"
                    strokeWidth="2"
                  />
                ) : null}
                <AxisTag
                  x={PAD.l + model.innerW}
                  y={model.yAt(bar.close)}
                  fill="var(--surface-tertiary)"
                  text={axisPrice(bar.close)}
                  light
                />
                <DateTag x={model.xAt(hover)} y={PAD.t + model.innerH} text={bar.date} maxX={PAD.l + model.innerW} />
              </g>
            ) : null}
          </svg>
        ) : null}
      </div>
    </figure>
  )
}

function AxisTag({
  x,
  y,
  fill,
  text,
  light = false,
}: {
  x: number
  y: number
  fill: string
  text: string
  light?: boolean
}) {
  return (
    <g>
      <rect x={x + 1} y={y - 10} width={PAD.r - 2} height={20} rx={3} fill={fill} />
      <text x={x + 8} y={y + 4} className={`num text-[11px] font-medium ${light ? 'fill-foreground' : 'fill-white'}`}>
        {text}
      </text>
    </g>
  )
}

function DateTag({ x, y, text, maxX }: { x: number; y: number; text: string; maxX: number }) {
  const w = 78
  const left = Math.max(0, Math.min(maxX - w, x - w / 2))
  return (
    <g>
      <rect x={left} y={y + 2} width={w} height={20} rx={3} fill="var(--surface-tertiary)" />
      <text x={left + w / 2} y={y + 16} textAnchor="middle" className="num fill-foreground text-[11px]">
        {text}
      </text>
    </g>
  )
}
