import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { t } from '../../lib/i18n'
import { NEW_TAB } from '../../lib/openCompany'
import { pick, stockName, ticker } from '../../lib/stocks'
import type { ChainEdge, ChainLayer } from '../../lib/themeAnalysis'
import { findNode, gicsPath } from '../../lib/gics'
import { findTheme, themePath } from '../../lib/themes'

/** 列间距（gap-x-12 = 48px），绕行的边走在这条空隙里 */
const GAP = 48
/** 绕到底部的边之间的垂直间距 */
const LANE = 10

/** 折线转成带圆角的路径 */
function roundedPath(points: [number, number][], r = 8): string {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1]
    const [x, y] = points[i]
    const [nx, ny] = points[i + 1]
    const inLen = Math.hypot(x - px, y - py)
    const outLen = Math.hypot(nx - x, ny - y)
    const k = Math.min(r, inLen / 2, outLen / 2)
    const ax = x - ((x - px) / (inLen || 1)) * k
    const ay = y - ((y - py) / (inLen || 1)) * k
    const bx = x + ((nx - x) / (outLen || 1)) * k
    const by = y + ((ny - y) / (outLen || 1)) * k
    d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`
  }
  const [lx, ly] = points[points.length - 1]
  return d + ` L${lx} ${ly}`
}

type Box = { left: number; right: number; top: number; bottom: number; cy: number; cx: number }

/**
 * 产业链拓扑图：layers 从左到右排成几列，节点是卡片，edges 用 SVG 曲线连起来。
 * 相邻两列之间的边画成平滑曲线；跨列或向左的“反向”边沿列间空隙绕到所有卡片下方再上来，不压卡片，反向边用虚线。
 * 悬停（或点按）一个节点：高亮它和直接相连的节点、显示连线上的说明，其余变淡。
 * 窄屏时横向滚动，不把列挤成一条。
 */
export function ChainMap({
  layers,
  edges,
  focus = null,
  compact = false,
  colWidth,
  badges,
  onActiveChange,
}: {
  layers: ChainLayer[]
  edges: ChainEdge[]
  /** 外部指定要突出的节点（如按分组筛选）；没有悬停时，其余节点和连线变淡 */
  focus?: Set<string> | null
  /** 紧凑卡片：用在主题全景图这类节点多、内容少的图 */
  compact?: boolean
  /** 固定列宽（px）；不传则各列平分宽度。几张图上下排列时用它对齐 */
  colWidth?: number
  /** 节点上额外显示的小标签（如全景图里“和悬停主题的关系”），按节点 id */
  badges?: Map<string, string>
  /** 悬停的节点变化时通知外部 */
  onActiveChange?: (id: string | null) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const nodeEls = useRef(new Map<string, HTMLElement>())
  const [boxes, setBoxes] = useState<Record<string, Box>>({})
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [active, setActiveState] = useState<string | null>(null)
  const setActive = (id: string | null) => {
    setActiveState(id)
    onActiveChange?.(id)
  }

  const column = new Map<string, number>()
  layers.forEach((layer, i) => layer.nodes.forEach((node) => column.set(node.id, i)))

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => {
      const base = el.getBoundingClientRect()
      const next: Record<string, Box> = {}
      nodeEls.current.forEach((node, id) => {
        const r = node.getBoundingClientRect()
        const left = r.left - base.left
        const top = r.top - base.top
        next[id] = { left, right: left + r.width, top, bottom: top + r.height, cy: top + r.height / 2, cx: left + r.width / 2 }
      })
      setBoxes(next)
      setSize({ w: base.width, h: base.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [layers])

  // 不是“相邻两列、从左到右”的边要绕到卡片下方，按出现顺序分车道
  const detours = edges.filter((edge) => (column.get(edge.to) ?? 0) - (column.get(edge.from) ?? 0) !== 1)

  const linked = new Set<string>()
  if (active) {
    linked.add(active)
    for (const edge of edges) {
      if (edge.from === active) linked.add(edge.to)
      if (edge.to === active) linked.add(edge.from)
    }
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div ref={wrap} className="relative" style={{ minWidth: colWidth ? layers.length * colWidth + (layers.length - 1) * GAP : layers.length * (compact ? 170 : 200) }} onMouseLeave={() => setActive(null)}>
        <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h} aria-hidden>
          <defs>
            {(['idle', 'on'] as const).map((kind) => (
              <marker key={kind} id={`chain-arrow-${kind}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L8 4 L0 8 z" className={kind === 'on' ? 'fill-accent' : 'fill-muted'} />
              </marker>
            ))}
          </defs>
          {edges.map((edge) => {
            const a = boxes[edge.from]
            const b = boxes[edge.to]
            if (!a || !b) return null
            const ca = column.get(edge.from) ?? 0
            const cb = column.get(edge.to) ?? 0
            const forward = ca < cb
            let d: string
            let mid: [number, number]
            if (cb - ca === 1) {
              // 相邻两列：平滑曲线，右侧出、左侧进
              const x1 = a.right
              const x2 = b.left - 2
              const dx = Math.max(24, (x2 - x1) / 2)
              d = `M${x1} ${a.cy} C${x1 + dx} ${a.cy} ${x2 - dx} ${b.cy} ${x2} ${b.cy}`
              mid = [(x1 + x2) / 2, (a.cy + b.cy) / 2]
            } else {
              // 跨列或反向：沿列间空隙走到所有卡片下方，横穿后再从空隙上来，不压任何卡片。
              // 每条这样的边占一条“车道”，彼此错开
              const lo = Math.min(ca, cb)
              const hi = Math.max(ca, cb)
              let floor = Math.max(a.bottom, b.bottom)
              for (const [id, box] of Object.entries(boxes)) {
                const c = column.get(id) ?? -1
                if (c >= lo && c <= hi) floor = Math.max(floor, box.bottom)
              }
              const lane = detours.indexOf(edge)
              const y = floor + 16 + lane * LANE
              const right = cb >= ca
              const x1 = right ? a.right : a.left
              const xa = x1 + (right ? 1 : -1) * (GAP / 2 - 4 + lane * 3)
              const x2 = right ? b.left - 2 : b.right + 2
              const xb = x2 + (right ? -1 : 1) * (GAP / 2 - 4 + lane * 3)
              d = roundedPath([
                [x1, a.cy],
                [xa, a.cy],
                [xa, y],
                [xb, y],
                [xb, b.cy],
                [x2, b.cy],
              ])
              mid = [(xa + xb) / 2, y]
            }
            const on = active != null && (edge.from === active || edge.to === active)
            const dim = active != null ? !on : focus != null && !(focus.has(edge.from) && focus.has(edge.to))
            return (
              <g key={`${edge.from}-${edge.to}`} className={`transition-opacity duration-200 ${dim ? 'opacity-15' : 'opacity-100'}`}>
                <path
                  d={d}
                  fill="none"
                  className={on ? 'stroke-accent' : 'stroke-muted/60'}
                  strokeWidth={on ? 2 : 1.25}
                  strokeDasharray={forward ? undefined : '5 4'}
                  markerEnd={`url(#chain-arrow-${on ? 'on' : 'idle'})`}
                />
                {on && edge.label ? (
                  <text
                    x={mid[0]}
                    y={mid[1] - 5}
                    textAnchor="middle"
                    paintOrder="stroke"
                    strokeWidth={4}
                    className="fill-accent stroke-surface text-[11px] font-medium"
                  >
                    {pick(edge.label)}
                  </text>
                ) : null}
              </g>
            )
          })}
        </svg>

        <div
          className="relative grid gap-x-12"
          style={{ gridTemplateColumns: `repeat(${layers.length}, ${colWidth ? `${colWidth}px` : 'minmax(0, 1fr)'})`, paddingBottom: detours.length ? 28 + detours.length * LANE : 8 }}
        >
          {layers.map((layer, i) => (
            <div key={i} className="flex flex-col">
              {pick(layer.name) ? <div className="mb-2 text-xs font-medium text-muted">{pick(layer.name)}</div> : null}
              <div className={`flex flex-1 flex-col justify-center ${compact ? 'gap-2' : 'gap-3'}`}>
                {layer.nodes.map((node) => {
                  const theme = node.theme ? findTheme(node.theme) : undefined
                  const industry = node.gics ? findNode(node.gics) : undefined
                  const dim = active != null ? !linked.has(node.id) : focus != null && !focus.has(node.id)
                  const on = active === node.id
                  const props = {
                    ref: (el: HTMLElement | null) => {
                      if (el) nodeEls.current.set(node.id, el)
                      else nodeEls.current.delete(node.id)
                    },
                    onMouseEnter: () => setActive(node.id),
                    className: `panel relative block ${compact ? 'px-3 py-2' : 'p-3'} text-foreground no-underline transition-[opacity,border-color] duration-200 ${
                      on || badges?.has(node.id) ? 'border-accent/70' : ''
                    } ${dim ? 'opacity-35' : 'opacity-100'} ${node.to ? 'cursor-pointer hover:text-accent' : 'cursor-default'}`,
                  }
                  const body = (
                    <>
                      <div className="text-sm font-semibold leading-snug">{pick(node.label)}</div>
                      {node.tag ? <div className="mt-0.5 text-[11px] font-medium text-accent">{pick(node.tag)}</div> : null}
                      {badges?.get(node.id) ? (
                        <div className="mt-1 inline-block rounded bg-accent/12 px-1.5 py-px text-[11px] font-medium text-accent">{badges.get(node.id)}</div>
                      ) : null}
                      {node.role ? <div className="mt-0.5 text-xs leading-snug text-muted">{pick(node.role)}</div> : null}
                      {node.stocks?.length && !node.to ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {node.stocks.map((secid) => (
                            <Link
                              key={secid}
                              to={`/c/${encodeURIComponent(secid)}`}
                              {...NEW_TAB}
                              title={stockName(secid)}
                              className="num rounded border border-border px-1.5 py-px text-[11px] font-semibold text-foreground no-underline hover:border-accent/60 hover:text-accent"
                            >
                              {ticker(secid)}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                      {industry && !node.to ? (
                        <Link to={gicsPath(industry)} className="mt-1.5 block text-[11px] text-link no-underline hover:underline">
                          {t('sectors.ai.seeIndustry', { name: pick(industry.name) })}
                        </Link>
                      ) : null}
                      {theme && !node.to ? (
                        <Link to={themePath(theme)} className="mt-1.5 block text-[11px] text-link no-underline hover:underline">
                          {t('sectors.ai.seeTheme', { name: pick(theme.name) })}
                        </Link>
                      ) : null}
                    </>
                  )
                  // 整张卡可点（如全景图里的主题）时用链接；否则点按只切换高亮，方便触屏
                  return node.to ? (
                    <Link key={node.id} to={node.to} {...props}>
                      {body}
                    </Link>
                  ) : (
                    <div key={node.id} {...props} onClick={() => setActive(on ? null : node.id)}>
                      {body}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
