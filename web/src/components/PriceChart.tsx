import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type Time,
} from 'lightweight-charts'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Bar } from '../../shared/types'
import { formatPrice } from '../lib/format'
import { isEn, t } from '../lib/i18n'

type Props = {
  bars: Bar[]
  currency: string
  height?: number
}

/** 均线：周期与颜色（颜色避开红涨绿跌）。 */
const MAS = [
  { n: 5, color: '#f5a524' },
  { n: 20, color: '#2962ff' },
  { n: 60, color: '#b45dd6' },
] as const

/** 快捷区间：点一下把图缩到最近 N 个月；之后仍可滚轮缩放、拖动。 */
const RANGES = [
  { id: '1m', months: 1, label: () => t('priceChart.1m') },
  { id: '3m', months: 3, label: () => t('priceChart.3m') },
  { id: '6m', months: 6, label: () => t('priceChart.6m') },
  { id: '1y', months: 12, label: () => t('priceChart.1y') },
  { id: '3y', months: 36, label: () => t('priceChart.3y') },
  { id: 'all', months: 0, label: () => t('priceChart.all') },
] as const
type RangeId = (typeof RANGES)[number]['id']

/** 把图缩到所选区间（按日期找起点，右侧留几根空位）。 */
function showRange(chart: IChartApi, bars: Bar[], id: RangeId) {
  const n = bars.length
  const months = RANGES.find((item) => item.id === id)?.months ?? 0
  if (!months || n < 2) {
    chart.timeScale().fitContent()
    return
  }
  const end = new Date(bars[n - 1].date)
  end.setMonth(end.getMonth() - months)
  const from = end.toISOString().slice(0, 10)
  let i = bars.findIndex((bar) => bar.date >= from)
  if (i < 0) i = 0
  chart.timeScale().setVisibleLogicalRange({ from: i - 0.5, to: n + 3 })
}

function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function palette() {
  return {
    text: cssVar('--muted', '#868993'),
    grid: cssVar('--separator', '#232733'),
    border: cssVar('--border', '#2a2e39'),
    up: cssVar('--up', '#f23645'),
    down: cssVar('--down', '#089981'),
  }
}

/** '#rrggbb' → rgba()；其他格式原样返回。 */
function withAlpha(color: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color)
  if (!m) return color
  const v = parseInt(m[1], 16)
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`
}

function priceText(value: number): string {
  if (Math.abs(value) >= 1000) return value.toFixed(1)
  if (Math.abs(value) >= 100) return value.toFixed(2)
  return value.toFixed(value >= 1 ? 2 : 3)
}

function volumeText(value: number): string {
  const abs = Math.abs(value)
  if (isEn()) {
    if (abs >= 1e9) return `${(abs / 1e9).toFixed(2)}B`
    if (abs >= 1e6) return `${(abs / 1e6).toFixed(2)}M`
    if (abs >= 1e3) return `${(abs / 1e3).toFixed(1)}K`
    return abs.toFixed(0)
  }
  if (abs >= 1e8) return `${(abs / 1e8).toFixed(2)}亿`
  if (abs >= 1e4) return `${(abs / 1e4).toFixed(2)}万`
  return abs.toFixed(0)
}

function movingAverage(bars: Bar[], n: number) {
  const out: { time: Time; value: number }[] = []
  let sum = 0
  bars.forEach((bar, i) => {
    sum += bar.close
    if (i >= n) sum -= bars[i - n].close
    if (i >= n - 1) out.push({ time: bar.date as Time, value: sum / n })
  })
  return out
}

/** 日 K 图（TradingView Lightweight Charts）：K 线 + 成交量 + MA5/20/60，滚轮缩放、拖动平移、十字光标。 */
export function PriceChart({ bars, currency, height = 380 }: Props) {
  const boxRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<{
    candle: ISeriesApi<'Candlestick'>
    volume: ISeriesApi<'Histogram'>
    mas: ISeriesApi<'Line'>[]
  } | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [range, setRange] = useState<RangeId | null>('1y')
  const rangeRef = useRef<RangeId | null>('1y')
  const pick = (id: RangeId) => {
    rangeRef.current = id
    setRange(id)
    if (chartRef.current) showRange(chartRef.current, bars, id)
  }
  // 用户自己滚轮缩放或拖动后，快捷区间不再高亮
  const manual = () => {
    if (rangeRef.current == null) return
    rangeRef.current = null
    setRange(null)
  }
  const indexByDate = useMemo(() => new Map(bars.map((bar, i) => [bar.date, i])), [bars])
  const hasVolume = useMemo(() => bars.some((bar) => (bar.volume ?? 0) > 0), [bars])

  // 建图一次；主题切换时重设颜色。
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const colors = palette()
    const chart = createChart(box, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: colors.text,
        fontSize: 11,
        fontFamily: getComputedStyle(document.body).fontFamily,
      },
      grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
      rightPriceScale: { borderColor: colors.border, scaleMargins: { top: 0.08, bottom: 0.24 } },
      timeScale: { borderColor: colors.border, rightOffset: 4, minBarSpacing: 0.5 },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { style: LineStyle.Dashed, labelBackgroundColor: colors.border },
        horzLine: { style: LineStyle.Dashed, labelBackgroundColor: colors.border },
      },
      localization: { locale: isEn() ? 'en-US' : 'zh-CN', priceFormatter: priceText },
    })
    const candle = chart.addSeries(CandlestickSeries, {
      upColor: colors.up,
      downColor: colors.down,
      borderUpColor: colors.up,
      borderDownColor: colors.down,
      wickUpColor: colors.up,
      wickDownColor: colors.down,
    })
    const volume = chart.addSeries(HistogramSeries, {
      priceScaleId: 'volume',
      priceFormat: { type: 'custom', formatter: volumeText },
      lastValueVisible: false,
      priceLineVisible: false,
    })
    chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } })
    const mas = MAS.map((ma) =>
      chart.addSeries(LineSeries, {
        color: ma.color,
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      }),
    )
    chartRef.current = chart
    seriesRef.current = { candle, volume, mas }

    const recolor = () => {
      const c = palette()
      chart.applyOptions({
        layout: { textColor: c.text },
        grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
        rightPriceScale: { borderColor: c.border },
        timeScale: { borderColor: c.border },
      })
      candle.applyOptions({ upColor: c.up, downColor: c.down, borderUpColor: c.up, borderDownColor: c.down, wickUpColor: c.up, wickDownColor: c.down })
    }
    const observer = new MutationObserver(recolor)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })

    return () => {
      observer.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [])

  // 喂数据。
  useEffect(() => {
    const chart = chartRef.current
    const series = seriesRef.current
    if (!chart || !series) return
    const colors = palette()
    series.candle.setData(bars.map((bar) => ({ time: bar.date as Time, open: bar.open, high: bar.high, low: bar.low, close: bar.close })))
    series.volume.setData(
      hasVolume
        ? bars.map((bar) => ({
            time: bar.date as Time,
            value: bar.volume ?? 0,
            color: withAlpha(bar.close >= bar.open ? colors.up : colors.down, 0.45),
          }))
        : [],
    )
    MAS.forEach((ma, i) => series.mas[i].setData(movingAverage(bars, ma.n)))
    chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: hasVolume ? 0.24 : 0.06 } })
    showRange(chart, bars, rangeRef.current ?? '1y')
  }, [bars, hasVolume])

  // 十字光标读数。
  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const onMove = (param: MouseEventParams<Time>) => {
      const i = param.time != null ? indexByDate.get(String(param.time)) : undefined
      setHover(i ?? null)
    }
    chart.subscribeCrosshairMove(onMove)
    return () => chart.unsubscribeCrosshairMove(onMove)
  }, [indexByDate])

  const empty = bars.length < 2
  const index = hover ?? bars.length - 1
  const bar = bars[index]
  const prev = index > 0 ? bars[index - 1].close : bar?.open
  const change = bar && prev ? ((bar.close - prev) / prev) * 100 : 0
  const tone = change >= 0 ? 'text-up' : 'text-down'
  const maValue = (n: number) => {
    if (index < n - 1) return null
    let sum = 0
    for (let k = index - n + 1; k <= index; k++) sum += bars[k].close
    return sum / n
  }

  return (
    <figure className="m-0">
      <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label={t('priceChart.rangeLabel')}>
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => pick(item.id)}
            className={`num cursor-pointer rounded-md border-0 px-2.5 py-1 text-xs transition-colors ${
              range === item.id ? 'bg-accent/15 font-medium text-accent' : 'bg-transparent text-muted hover:bg-surface-secondary hover:text-foreground'
            }`}
          >
            {item.label()}
          </button>
        ))}
      </div>
      {bar ? (
        <div className="num mb-2 flex min-h-6 flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
          <span className="text-muted">{bar.date}</span>
          <span>
            <span className="text-muted">{t('priceChart.o')}</span> {priceText(bar.open)}
          </span>
          <span>
            <span className="text-muted">{t('priceChart.h')}</span> {priceText(bar.high)}
          </span>
          <span>
            <span className="text-muted">{t('priceChart.l')}</span> {priceText(bar.low)}
          </span>
          <span>
            <span className="text-muted">{t('priceChart.c')}</span> <span className={tone}>{priceText(bar.close)}</span>
          </span>
          <span className={tone}>
            {change >= 0 ? '+' : ''}
            {change.toFixed(2)}%
          </span>
          {bar.volume ? (
            <span>
              <span className="text-muted">{t('priceChart.vol')}</span> {volumeText(bar.volume)}
            </span>
          ) : null}
          {MAS.map((ma) => {
            const v = maValue(ma.n)
            return v == null ? null : (
              <span key={ma.n} style={{ color: ma.color }}>
                MA{ma.n} {priceText(v)}
              </span>
            )
          })}
        </div>
      ) : null}
      <div
        ref={boxRef}
        onWheel={manual}
        onPointerMove={(event) => (event.buttons ? manual() : undefined)}
        className="relative w-full"
        style={{ height }}
        role="img"
        aria-label={
          empty
            ? t('priceChart.noDailyDataPeriod')
            : t('priceChart.priceChartChangeLast', {
                date: bars[0].date,
                date2: bars[bars.length - 1].date,
                value: (((bars[bars.length - 1].close - bars[0].close) / bars[0].close) * 100).toFixed(1),
                close: formatPrice(bars[bars.length - 1].close, currency),
              })
        }
      >
        {empty ? <p className="absolute inset-0 m-0 grid place-items-center text-sm text-muted">{t('priceChart.noDailyDataPeriod')}</p> : null}
      </div>
    </figure>
  )
}
