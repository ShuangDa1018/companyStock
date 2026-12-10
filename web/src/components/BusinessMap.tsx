import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { BusinessMix, Segment, SegmentGroup } from '../../shared/types'
import { useTheme } from '../hooks/useTheme'
import { segmentName } from '../lib/english'
import { formatMoney, formatPct, reportNameText } from '../lib/format'
import { t } from '../lib/i18n'

const PRODUCT_COLORS = ['#2962ff', '#26a69a', '#ab47bc', '#ffa726', '#42a5f5', '#ef5350', '#66bb6a', '#78909c']
const REGION_COLORS = ['#5c6bc0', '#26a69a', '#8d6e63', '#42a5f5', '#ec407a', '#7e57c2', '#78909c', '#ff7043']
const FALLBACK_COLOR = '#787b86'

type Hit = {
  key: string
  x: number
  y: number
  w: number
  h: number
  text: string
}

type Palette = {
  ink: string
  muted: string
  line: string
  sheet: string
  sans: string
  mono: string
}

function readPalette(el: HTMLElement): Palette {
  const css = getComputedStyle(el)
  const get = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    ink: get('--foreground', '#d1d4dc'),
    muted: get('--muted', '#787b86'),
    line: get('--border', '#2a2e39'),
    sheet: get('--surface', '#161a25'),
    sans: get('--font-ui', 'sans-serif'),
    mono: get('--font-num', 'monospace'),
  }
}

function colorMap(mix: BusinessMix): Map<string, string> {
  const map = new Map<string, string>()
  const names = [
    ...(mix.product?.items.map((item) => item.name) ?? []),
    ...mix.history.flatMap((group) => group.items.map((item) => item.name)),
  ]
  for (const name of names) {
    if (map.has(name)) continue
    map.set(name, name === '其他' ? FALLBACK_COLOR : (PRODUCT_COLORS[map.size] ?? FALLBACK_COLOR))
  }
  return map
}

function withAlpha(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text
  let cut = text
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1)
  return `${cut}…`
}

function describe(item: Segment, currency: string | null, marginPeriod: string | null, period: string): string {
  const name = segmentName(item.name)
  const parts = [t('businessMap.revenue', { name, ratio: formatPct(item.ratio) })]
  if (item.revenue != null)
    parts.push(t('businessMap.revenue2', { revenue: formatMoney(item.revenue, currency) }))
  if (item.margin != null) {
    const when = marginPeriod ? t('businessMap.marginPeriod', { period: reportNameText(marginPeriod) ?? marginPeriod }) : ''
    parts.push(t('businessMap.grossMargin', { margin: formatPct(item.margin), when }))
  }
  return t('businessMap.summary', { summary: parts.join(t('common.comma')), period: reportNameText(period) ?? period })
}

function stack(items: Segment[], top: number, height: number, gap: number, min: number): { y: number; h: number }[] {
  const total = items.reduce((sum, item) => sum + item.ratio, 0) || 1
  const free = Math.max(0, height - gap * (items.length - 1) - min * items.length)
  let y = top
  return items.map((item) => {
    const h = min + (free * item.ratio) / total
    const slot = { y, h }
    y += h + gap
    return slot
  })
}

function band(ctx: CanvasRenderingContext2D, x0: number, a0: number, a1: number, x1: number, b0: number, b1: number) {
  const mid = (x0 + x1) / 2
  ctx.beginPath()
  ctx.moveTo(x0, a0)
  ctx.bezierCurveTo(mid, a0, mid, b0, x1, b0)
  ctx.lineTo(x1, b1)
  ctx.bezierCurveTo(mid, b1, mid, a1, x0, a1)
  ctx.closePath()
  ctx.fill()
}

type Label = { want: number; lines: string[]; color: string; anchor: number }

function placeLabels(labels: Label[], top: number, bottom: number): number[] {
  const out: number[] = []
  let floor = top
  for (const label of labels) {
    const h = label.lines.length * 16
    const y = Math.max(label.want - h / 2, floor)
    out.push(y)
    floor = y + h + 4
  }
  let ceiling = bottom
  for (let i = labels.length - 1; i >= 0; i -= 1) {
    const h = labels[i].lines.length * 16
    out[i] = Math.max(top, Math.min(out[i], ceiling - h))
    ceiling = out[i] - 4
  }
  return out
}

function drawLabels(
  ctx: CanvasRenderingContext2D,
  labels: Label[],
  tops: number[],
  x: number,
  align: 'left' | 'right',
  width: number,
  palette: Palette,
) {
  labels.forEach((label, index) => {
    const y = tops[index]
    const h = label.lines.length * 16
    const center = y + h / 2
    if (Math.abs(center - label.anchor) > 4) {
      ctx.strokeStyle = palette.line
      ctx.lineWidth = 1
      ctx.beginPath()
      const edge = align === 'right' ? x + 4 : x - 4
      ctx.moveTo(edge, center)
      ctx.lineTo(align === 'right' ? x + 10 : x - 10, label.anchor)
      ctx.stroke()
    }
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    label.lines.forEach((line, row) => {
      ctx.font = row === 0 ? `500 13px ${palette.sans}` : `11px ${palette.mono}`
      ctx.fillStyle = row === 0 ? palette.ink : palette.muted
      ctx.fillText(fit(ctx, line, width), x, y + 8 + row * 16)
    })
  })
}

export function BusinessMap({ mix, companyName }: { mix: BusinessMix; companyName: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hitsRef = useRef<Hit[]>([])
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<Hit | null>(null)
  const [theme] = useTheme()

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver((entries) => {
      setWidth(Math.floor(entries[0].contentRect.width))
    })
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width < 200) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const palette = readPalette(canvas)
    const colors = colorMap(mix)
    const product = mix.product
    const region = mix.region
    const narrow = width < 560
    const hits: Hit[] = []

    // 产品和地区都不画流向时（期数不同或含内部交易，由外面画条形），只画历年结构
    const hasFlow = !!(product || region)
    const rows = Math.max(product?.items.length ?? 0, region?.items.length ?? 0)
    const flowTop = 46
    const flowHeight = Math.max(200, Math.min(400, rows * 46))
    const historyTop = hasFlow ? flowTop + flowHeight + 46 : 14
    const historyRow = 26
    const historyGap = 12
    const legendNames = [...new Set(mix.history.flatMap((group) => group.items.map((item) => item.name)))]
    ctx.font = `12px ${palette.sans}`
    const legend: { name: string; x: number; row: number }[] = []
    let legendX = 0
    let legendRow = 0
    for (const name of legendNames) {
      const w = 16 + ctx.measureText(segmentName(name)).width + 18
      if (legendX > 0 && legendX + w > width) {
        legendX = 0
        legendRow += 1
      }
      legend.push({ name, x: legendX, row: legendRow })
      legendX += w
    }
    const legendHeight = legend.length ? (legendRow + 1) * 20 + 12 : 0
    const historyHeight = mix.history.length
      ? 28 + mix.history.length * historyRow + (mix.history.length - 1) * historyGap + legendHeight
      : 0
    const height = (mix.history.length ? historyTop + historyHeight : flowTop + flowHeight) + 8

    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const labelWidth = Math.round(width * (region && product ? (narrow ? 0.3 : 0.27) : 0.36))
    const barW = 12
    const coreW = 22
    const productX = product ? labelWidth : 0
    const regionX = region ? width - labelWidth - barW : width
    const coreX =
      product && region ? Math.round(width / 2 - coreW / 2) : product ? width - labelWidth - coreW : labelWidth

    ctx.textBaseline = 'alphabetic'
    ctx.font = `11px ${palette.mono}`
    ctx.fillStyle = palette.muted
    if (product) {
      ctx.textAlign = 'right'
      ctx.fillText(
        fit(ctx, `${t('businessMap.bySegment')} · ${reportNameText(product.period)}`, labelWidth + barW),
        productX + barW,
        18,
      )
    }
    if (region) {
      ctx.textAlign = 'left'
      ctx.fillText(
        fit(ctx, `${t('businessMap.byRegion')} · ${reportNameText(region.period)}`, labelWidth + barW),
        regionX,
        18,
      )
    }
    if (hasFlow) {
      ctx.textAlign = 'center'
      ctx.font = `600 14px ${palette.sans}`
      ctx.fillStyle = palette.ink
      ctx.fillText(fit(ctx, companyName, narrow ? 120 : 200), coreX + coreW / 2, 18)
      ctx.font = `11px ${palette.mono}`
      ctx.fillStyle = palette.muted
      ctx.fillText(t('businessMap.revenue3'), coreX + coreW / 2, 34)

      ctx.fillStyle = palette.ink
      ctx.fillRect(coreX, flowTop, coreW, flowHeight)
    }

    const drawSide = (group: SegmentGroup, side: 'product' | 'region') => {
      const isProduct = side === 'product'
      const barX = isProduct ? productX : regionX
      const slots = stack(group.items, flowTop, flowHeight, 8, 3)
      const core = stack(group.items, flowTop, flowHeight, 0, 0)
      const labels: Label[] = []
      group.items.forEach((item, index) => {
        const color = isProduct
          ? (colors.get(item.name) ?? FALLBACK_COLOR)
          : item.name === '其他'
            ? FALLBACK_COLOR
            : (REGION_COLORS[index] ?? FALLBACK_COLOR)
        const key = `${side}:${item.name}`
        const on = active?.key === key
        const slot = slots[index]
        const target = core[index]
        ctx.fillStyle = withAlpha(color, on ? 0.55 : active ? 0.14 : 0.3)
        if (isProduct) band(ctx, barX + barW, slot.y, slot.y + slot.h, coreX, target.y, target.y + target.h)
        else band(ctx, coreX + coreW, target.y, target.y + target.h, barX, slot.y, slot.y + slot.h)
        ctx.fillStyle = color
        ctx.fillRect(barX, slot.y, barW, slot.h)

        const share = formatPct(item.ratio)
        const money = item.revenue != null && !narrow ? ` · ${formatMoney(item.revenue, null)}` : ''
        const margin =
          item.margin == null
            ? ''
            : narrow
              ? ` ${t('businessMap.gm')}${formatPct(item.margin, false, 0)}`
              : ` · ${t('businessMap.gm')} ${formatPct(item.margin, false, 0)}`
        labels.push({
          want: slot.y + slot.h / 2,
          anchor: slot.y + slot.h / 2,
          color,
          lines:
            slot.h >= 28 || !narrow
              ? [segmentName(item.name), `${share}${money}${margin}`]
              : [`${share} ${segmentName(item.name)}`],
        })
        const text = describe(
          item,
          mix.currency,
          isProduct && item.margin != null ? mix.marginPeriod : null,
          group.period,
        )
        hits.push({
          key,
          x: barX - (isProduct ? labelWidth : 0),
          y: slot.y,
          w: labelWidth + barW,
          h: Math.max(slot.h, 16),
          text,
        })
      })
      const tops = placeLabels(labels, flowTop - 4, flowTop + flowHeight + 6)
      drawLabels(
        ctx,
        labels,
        tops,
        isProduct ? barX - 10 : barX + barW + 10,
        isProduct ? 'right' : 'left',
        labelWidth - 14,
        palette,
      )
      labels.forEach((label, index) => {
        const item = group.items[index]
        const key = `${side}:${item.name}`
        hits.push({
          key,
          x: isProduct ? 0 : barX + barW,
          y: tops[index],
          w: labelWidth,
          h: label.lines.length * 16,
          text: hits.find((hit) => hit.key === key)?.text ?? '',
        })
      })
    }

    if (product) drawSide(product, 'product')
    if (region) drawSide(region, 'region')

    if (mix.history.length) {
      ctx.strokeStyle = palette.line
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, historyTop - 22)
      ctx.lineTo(width, historyTop - 22)
      ctx.stroke()
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.font = `11px ${palette.mono}`
      ctx.fillStyle = palette.muted
      ctx.fillText(t('businessMap.segmentMixByYear'), 0, historyTop)
      const yearW = 58
      const barLeft = yearW
      const barWidth = width - yearW
      mix.history.forEach((group, row) => {
        const y = historyTop + 16 + row * (historyRow + historyGap)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.font = `12px ${palette.mono}`
        ctx.fillStyle = palette.ink
        ctx.fillText(group.period.slice(0, 4), 0, y + historyRow / 2)
        const total = group.items.reduce((sum, item) => sum + item.ratio, 0) || 1
        let x = barLeft
        for (const item of group.items) {
          const w = (barWidth * item.ratio) / total
          const color = colors.get(item.name) ?? FALLBACK_COLOR
          const key = `history:${group.period}:${item.name}`
          ctx.fillStyle =
            active && active.key !== key && !active.key.endsWith(`:${item.name}`) ? withAlpha(color, 0.35) : color
          ctx.fillRect(x, y, Math.max(w - 1, 0.5), historyRow)
          if (w > 44) {
            ctx.fillStyle = palette.sheet
            ctx.textAlign = 'center'
            ctx.font = `11px ${palette.mono}`
            ctx.fillText(formatPct(item.ratio, false, 0), x + w / 2, y + historyRow / 2)
          }
          hits.push({ key, x, y, w, h: historyRow, text: describe(item, mix.currency, null, group.period) })
          x += w
        }
      })
      const legendTop = historyTop + 16 + mix.history.length * (historyRow + historyGap) - historyGap + 14
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.font = `12px ${palette.sans}`
      for (const item of legend) {
        const y = legendTop + item.row * 20 + 8
        ctx.fillStyle = colors.get(item.name) ?? FALLBACK_COLOR
        ctx.fillRect(item.x, y - 5, 10, 10)
        ctx.fillStyle = palette.muted
        ctx.fillText(segmentName(item.name), item.x + 16, y)
      }
    }

    hitsRef.current = hits
  }, [mix, companyName, width, active, theme])

  const locate = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const hit = hitsRef.current.find(
      (item) => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h,
    )
    setActive((current) => (current?.key === hit?.key ? current : (hit ?? null)))
  }

  const lead = mix.product?.items[0] ?? mix.region?.items[0]
  const summary = lead
    ? t('businessMap.largestShareRevenue', { name: segmentName(lead.name), ratio: formatPct(lead.ratio) })
    : ''

  return (
    <figure className="m-0 mb-2" ref={wrapRef}>
      <canvas
        className="block w-full touch-pan-y"
        ref={canvasRef}
        role="img"
        aria-label={t('businessMap.revenueBreakdown', { companyName, summary })}
        onPointerMove={locate}
        onPointerDown={locate}
        onPointerLeave={() => setActive(null)}
      />
      <figcaption className="mt-3 min-h-[2.6em] max-w-[68ch] text-xs text-muted">
        {active
          ? active.text
          : `${summary}${t('businessMap.hoverBlockSeeRevenue')}`}
      </figcaption>
    </figure>
  )
}
