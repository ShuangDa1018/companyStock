import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import type { Peer } from '../../../shared/types'
import { isEn, t } from '../../lib/i18n'
import { NEW_TAB } from '../../lib/openCompany'
import { pick, stockName, ticker } from '../../lib/stocks'
import type { ChainEdge, ChainLayer, ChainNode, SupplyLevel } from '../../lib/themeAnalysis'
import { findNode, gicsPath } from '../../lib/gics'
import { findTheme, themePath } from '../../lib/themes'

/** 列间距：紧凑图 48px；普通图 72px，留出位置放连线上的文字。绕行的边也走在这条空隙里 */
const GAP_COMPACT = 48
const GAP = 64
/** 连线文字之间至少隔开的高度，防止几条边的文字叠在一起 */
const LABEL_STEP = 20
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

type Box = {
  left: number
  right: number
  top: number
  bottom: number
  cy: number
  cx: number
}

/**
 * 产业链拓扑图：layers 从左到右排成几列，节点是卡片，edges 用 SVG 曲线连起来。
 * 相邻两列之间的边画成平滑曲线；跨列或向左的“反向”边沿列间空隙绕到所有卡片下方再上来，不压卡片，反向边用虚线。
 * 悬停（或点按）一个节点：高亮它和直接相连的节点、显示连线上的说明，其余变淡；
 * 节点或连线带 detail（公司产业链）时，旁边浮出详情卡：具体产品、金额，以及和上下游各是什么关系。
 * 连线文字画在卡片上层，不会被卡片挡住。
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
  peers,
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
  /** 公司图：本公司和直接对手的行情财务（/api/insight 的 peers）。节点上 rivals 列的对手据此显示名字和对比 */
  peers?: Peer[]
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const nodeEls = useRef(new Map<string, HTMLElement>())
  const [boxes, setBoxes] = useState<Record<string, Box>>({})
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [active, setActiveState] = useState<string | null>(null)
  // 悬停的连线和鼠标位置（相对整张图）：在鼠标旁边显示这条线的说明
  const [hoverEdge, setHoverEdge] = useState<{ key: string; x: number; y: number } | null>(null)
  const setActive = (id: string | null) => {
    setActiveState(id)
    onActiveChange?.(id)
  }

  const gap = compact ? GAP_COMPACT : GAP
  const peerByCode = new Map((peers ?? []).map((peer) => [peer.code, peer]))
  const rivalsOf = (node?: ChainNode) => (node?.rivals ?? []).map((code) => peerByCode.get(code)).filter((p): p is Peer => p != null)
  const column = new Map<string, number>()
  const nodeById = new Map<string, ChainNode>()
  layers.forEach((layer, i) =>
    layer.nodes.forEach((node) => {
      column.set(node.id, i)
      nodeById.set(node.id, node)
    }),
  )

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
        next[id] = {
          left,
          right: left + r.width,
          top,
          bottom: top + r.height,
          cy: top + r.height / 2,
          cx: left + r.width / 2,
        }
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

  const labels: EdgeLabel[] = []
  const hits: { edge: ChainEdge; d: string }[] = []

  return (
    <div className="overflow-x-auto pb-1">
      <div
        ref={wrap}
        className="relative"
        style={{
          minWidth: colWidth ? layers.length * colWidth + (layers.length - 1) * gap : layers.length * 170 + (layers.length - 1) * gap,
        }}
        onMouseLeave={() => {
          setActive(null)
          setHoverEdge(null)
        }}
      >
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
              const xa = x1 + (right ? 1 : -1) * (gap / 2 - 4 + lane * 3)
              const x2 = right ? b.left - 2 : b.right + 2
              const xb = x2 + (right ? -1 : 1) * (gap / 2 - 4 + lane * 3)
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
            const key = `${edge.from}-${edge.to}`
            if (edge.detail || edge.label) hits.push({ edge, d })
            const on = hoverEdge != null ? hoverEdge.key === key : active != null && (edge.from === active || edge.to === active)
            const dim = hoverEdge != null || active != null ? !on : focus != null && !(focus.has(edge.from) && focus.has(edge.to))
            if (on && edge.label)
              labels.push({
                key: `${edge.from}-${edge.to}`,
                x: mid[0],
                y: mid[1],
                text: pick(edge.label),
              })
            return (
              <g key={`${edge.from}-${edge.to}`} className={`transition-opacity duration-200 ${dim ? 'opacity-15' : 'opacity-100'}`}>
                {/* 进场：实线从起点描到终点，虚线（反向）淡入；按起点所在列先后出现 */}
                <path
                  d={d}
                  fill="none"
                  pathLength={forward ? 1 : undefined}
                  className={`${forward ? 'animate-draw' : 'animate-fade-in'} ${on ? 'stroke-accent' : 'stroke-muted/60'}`}
                  style={{ animationDelay: `${200 + ca * 120}ms` }}
                  strokeWidth={on ? 2 : 1.25}
                  strokeDasharray={forward ? undefined : '5 4'}
                  markerEnd={`url(#chain-arrow-${on ? 'on' : 'idle'})`}
                />
              </g>
            )
          })}
        </svg>

        <div
          className="relative grid"
          style={{
            columnGap: gap,
            gridTemplateColumns: `repeat(${layers.length}, ${colWidth ? `${colWidth}px` : 'minmax(0, 1fr)'})`,
            paddingBottom: detours.length ? 28 + detours.length * LANE : 8,
          }}
        >
          {layers.map((layer, i) => (
            <div key={i} className="animate-fade-in flex flex-col" style={{ animationDelay: `${i * 90}ms` }}>
              {pick(layer.name) ? <div className={`mb-2 text-xs font-medium ${layer.self ? 'text-accent' : 'text-muted'}`}>{pick(layer.name)}</div> : null}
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
                    } ${dim ? 'opacity-35' : 'opacity-100'} ${node.to ? 'cursor-pointer hover:text-accent' : node.detail ? 'cursor-help' : 'cursor-default'}`,
                  }
                  const body = (
                    <>
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="text-sm font-semibold leading-snug">{pick(node.label)}</div>
                        {node.supply && node.supply.level !== 'balanced' ? <SupplyChip level={node.supply.level} /> : null}
                      </div>
                      {node.tag ? <div className="mt-0.5 text-[11px] font-medium text-accent">{pick(node.tag)}</div> : null}
                      {badges?.get(node.id) ? (
                        <div className="mt-1 inline-block rounded bg-accent/12 px-1.5 py-px text-[11px] font-medium text-accent">{badges.get(node.id)}</div>
                      ) : null}
                      {node.role ? <div className="mt-0.5 text-xs leading-snug text-muted">{pick(node.role)}</div> : null}
                      {node.revenueShare ? <ShareBar share={node.revenueShare} compact /> : null}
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
                          {t('sectors.ai.seeIndustry', {
                            name: pick(industry.name),
                          })}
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

        {/* 连线的悬停区：透明的粗线，只有线条本身接鼠标 */}
        <svg className="pointer-events-none absolute inset-0 z-[5]" width={size.w} height={size.h} aria-hidden>
          {hits.map(({ edge, d }) => {
            const key = `${edge.from}-${edge.to}`
            const track = (e: React.MouseEvent) => {
              const r = wrap.current?.getBoundingClientRect()
              if (r) setHoverEdge({ key, x: e.clientX - r.left, y: e.clientY - r.top })
            }
            return (
              <path
                key={key}
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth={14}
                className="cursor-help"
                style={{ pointerEvents: 'stroke' }}
                onMouseEnter={track}
                onMouseMove={track}
                onMouseLeave={() => setHoverEdge(null)}
              />
            )
          })}
        </svg>
        {hoverEdge ? <EdgeTip hover={hoverEdge} edges={edges} width={size.w} /> : null}

        {/* 连线文字：画在卡片上层；同一条空隙里的几段文字按高度错开，不互相压住 */}
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
          {spread(labels).map((label) => (
            <span
              key={label.key}
              data-chain-label
              className="animate-fade-in absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded border border-accent/40 bg-surface px-1.5 py-px text-[11px] font-medium leading-4 text-accent shadow-sm"
              style={{ left: label.x, top: label.y }}
            >
              {label.text}
            </span>
          ))}
        </div>
      </div>
      {active ? (
        <DetailCard
          key={active}
          area={wrap.current ?? undefined}
          anchor={nodeEls.current.get(active)}
          node={nodeById.get(active)}
          rivals={rivalsOf(nodeById.get(active))}
        />
      ) : null}
    </div>
  )
}

/** 对手的名字：中文界面用中文名，英文界面有英文名就用英文名 */
function peerLabel(peer: Peer): string {
  return shortName(isEn() && peer.nameEn ? peer.nameEn : peer.name)
}

/** 去掉名字末尾的公司形式和股票类别：Spotify Technology S.A. → Spotify，谷歌-A → 谷歌，美团-W → 美团 */
const SUFFIX = /[\s,]+(Inc|Corp|Corporation|Co|Company|Ltd|Limited|plc|S\.?A|N\.?V|AG|SE|Holdings?|Group|Technology|Technologies|Class [A-C])\.?$/i
function shortName(name: string): string {
  let out = name.trim()
  for (let prev = ''; prev !== out;) {
    prev = out
    out = out.replace(SUFFIX, '').replace(/-(A|B|C|W|SW|S)$/, '')
  }
  return out || name
}

/** 占营收百分比：数字加一条进度条；compact 用在图上的卡片里 */
function ShareBar({ share, compact }: { share: NonNullable<ChainNode['revenueShare']>; compact?: boolean }) {
  const pct = Math.round(share.pct * 10) / 10
  const shown = share.pct < 0.1 ? '<0.1' : String(pct)
  return (
    <div className={compact ? 'mt-1.5' : 'mt-2.5 rounded-lg bg-accent/8 px-2.5 py-2'}>
      <div className="flex items-baseline gap-1.5">
        <span className={`num font-semibold text-accent ${compact ? 'text-[13px]' : 'text-xl leading-none'}`}>{shown}%</span>
        <span className={`text-muted ${compact ? 'text-[11px]' : 'text-xs'}`}>
          {t('sectors.share.label')}
          {compact ? '' : ` · ${pick(share.period)}`}
        </span>
      </div>
      <div className={`overflow-hidden rounded-full bg-border/70 ${compact ? 'mt-1 h-1' : 'mt-1.5 h-1.5'}`}>
        <div className="animate-grow-x h-full rounded-full bg-accent" style={{ width: `${Math.min(100, Math.max(2, pct))}%` }} />
      </div>
    </div>
  )
}

/** 金额类的行在详情卡里加粗高亮 */
const SHARE_LABEL = /占比|份额|share|mix/i
const MARKET_SHARE = /份额|市占|market share/i
const MONEY_LABEL = /金额|收入|营收|采购|合同|revenue|sales|spend|contract/i

/** 供需状态的颜色：紧缺红、偏紧橙、平衡灰、过剩蓝 */
const SUPPLY_TONE: Record<SupplyLevel, string> = {
  shortage: 'border-danger/50 bg-danger/12 text-danger',
  tight: 'border-warning/50 bg-warning/12 text-warning',
  balanced: 'border-border text-muted',
  surplus: 'border-accent/40 bg-accent/10 text-accent',
}

function SupplyChip({ level }: { level: SupplyLevel }) {
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded border px-1.5 py-px text-[10.5px] font-medium leading-4 ${SUPPLY_TONE[level]}`}>
      {t(`sectors.supply.${level}`)}
    </span>
  )
}

type EdgeLabel = { key: string; x: number; y: number; text: string }

/** 按横坐标分组（同一条列间空隙），组内按纵坐标排开，相邻两段至少隔 LABEL_STEP */
function spread(labels: EdgeLabel[]): EdgeLabel[] {
  const groups = new Map<number, EdgeLabel[]>()
  for (const label of labels) {
    const key = Math.round(label.x / 40)
    groups.set(key, [...(groups.get(key) ?? []), label])
  }
  const out: EdgeLabel[] = []
  for (const group of groups.values()) {
    group.sort((a, b) => a.y - b.y)
    let last = -Infinity
    for (const label of group) {
      const y = Math.max(label.y, last + LABEL_STEP)
      out.push({ ...label, y })
      last = y
    }
  }
  return out
}

/**
 * 悬停节点的详情卡：节点的 detail，加上它每条连线的说明（和谁、是什么关系、多大规模）。
 * 挂到 body 上用固定定位，不被图的横向滚动容器裁掉；优先放在节点右边，放不下放左边，再不行放下面。
 */
function DetailCard({
  area,
  anchor,
  node,
  rivals = [],
}: {
  /** 整张图的容器：用来找连线文字的位置，弹框尽量不压住它们 */
  area?: HTMLElement
  anchor?: HTMLElement
  node?: ChainNode
  /** 在这块业务上竞争的对手，只列名字 */
  rivals?: Peer[]
}) {
  const card = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  // 从节点连到弹框的引线（视口坐标）：弹框离节点较远（比如放到边栏上）时也看得出它属于哪个节点
  const [lead, setLead] = useState<{
    x1: number
    y1: number
    x2: number
    y2: number
  } | null>(null)
  const hasDetail = node != null && (node.detail != null || (node.facts?.length ?? 0) > 0 || rivals.length > 0)

  useLayoutEffect(() => {
    if (!hasDetail || !anchor) return
    const place = () => {
      const el = card.current
      if (!el) return
      const r = anchor.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      const vw = window.innerWidth
      const vh = window.innerHeight
      const clamp = (left: number, top: number) => ({
        left: Math.min(Math.max(8, left), vw - w - 8),
        top: Math.min(Math.max(8, top), vh - h - 8),
      })
      // 候选位置按偏好排：整张图右侧 / 左侧（压在边栏上，不挡图）、节点右边、左边、整张图下方、节点上方。
      // 先比压住的连线文字，再比压住图的面积，都一样时取靠前的
      const map = area?.getBoundingClientRect()
      const candidates = [
        ...(map ? [clamp(map.right + 12, r.top), clamp(map.left - 12 - w, r.top)] : []),
        clamp(r.right + 12, r.top),
        clamp(r.left - 12 - w, r.top),
        ...(map ? [clamp(r.left, map.bottom + 8)] : []),
        clamp(r.left, r.top - 8 - h),
      ].filter((c) => c.left + w <= r.left - 4 || c.left >= r.right + 4 || c.top + h <= r.top - 4 || c.top >= r.bottom + 4)
      const labels = area ? [...area.querySelectorAll<HTMLElement>('[data-chain-label]')].map((x) => x.getBoundingClientRect()) : []
      const overlap = (c: { left: number; top: number }, b: { left: number; right: number; top: number; bottom: number }) => {
        const x = Math.min(c.left + w, b.right) - Math.max(c.left, b.left)
        const y = Math.min(c.top + h, b.bottom) - Math.max(c.top, b.top)
        return x > 0 && y > 0 ? x * y : 0
      }
      const covered = (c: { left: number; top: number }) => labels.reduce((sum, b) => sum + overlap(c, b), 0) * 1000 + (map ? overlap(c, map) : 0)
      let best = candidates[0] ?? clamp(r.left, r.bottom + 8)
      let bestCover = Infinity
      for (const c of candidates) {
        const cover = covered(c)
        if (cover < bestCover - 1) {
          best = c
          bestCover = cover
        }
      }
      const { left, top } = best
      setPos({ left, top })
      const toRight = left >= r.right
      const toLeft = left + w <= r.left
      if (toRight || toLeft) {
        const y1 = r.top + Math.min(24, r.height / 2)
        setLead({
          x1: toRight ? r.right : r.left,
          y1,
          x2: toRight ? left : left + w,
          y2: Math.min(Math.max(y1, top + 16), top + h - 16),
        })
      } else setLead(null)
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [anchor, area, node, hasDetail])

  if (!hasDetail || !node) return null
  // 已经有“占营收”进度条时，不再列“占比/份额”这类口径各异的百分比（常是别的季度或业务内部构成，放一起容易看混）；
  // 真正讲市场份额的（值里写了“份额/市占”）保留
  const facts = (node.facts ?? []).filter(
    (fact) => !(node.revenueShare && SHARE_LABEL.test(fact.label.zh + ' ' + fact.label.en) && !MARKET_SHARE.test(fact.value.zh + ' ' + fact.value.en)),
  )
  return createPortal(
    <>
      {pos && lead ? (
        <svg className="pointer-events-none fixed inset-0 z-40 h-full w-full" aria-hidden>
          <path
            d={`M${lead.x1},${lead.y1} C${(lead.x1 + lead.x2) / 2},${lead.y1} ${(lead.x1 + lead.x2) / 2},${lead.y2} ${lead.x2},${lead.y2}`}
            className="fill-none stroke-accent"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <circle cx={lead.x1} cy={lead.y1} r={3.5} className="fill-accent" />
        </svg>
      ) : null}
      <div
        ref={card}
        role="tooltip"
        className="animate-pop-in pointer-events-none fixed z-50 w-[360px] max-w-[calc(100vw-16px)] rounded-xl border border-accent/70 bg-surface p-3.5 text-foreground shadow-[0_0_0_1px_rgb(41_98_255/0.35),0_0_18px_2px_rgb(41_98_255/0.45),0_0_42px_6px_rgb(41_98_255/0.2)]"
        style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: 0 }}
      >
        <div className="text-sm font-semibold">{pick(node.label)}</div>
        {node.role ? <div className="mt-0.5 text-xs text-muted">{pick(node.role)}</div> : null}
        {node.revenueShare ? (
          <div className="mt-2 text-[12.5px]">
            <span className="text-muted">{t('sectors.share.label')} </span>
            <span className="num font-semibold text-accent">{node.revenueShare.pct < 0.1 ? '<0.1' : node.revenueShare.pct}%</span>
            <span className="text-muted"> · {pick(node.revenueShare.period)}</span>
          </div>
        ) : null}
        {rivals.length ? (
          <div className="mt-2 text-xs leading-relaxed">
            <span className="text-muted">{t('sectors.rivals.label')}：</span>
            {rivals.map(peerLabel).join(isEn() ? ', ' : '、')}
          </div>
        ) : null}
        {facts.length ? (
          <dl className="m-0 mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[12.5px] leading-snug">
            {facts.map((fact, i) => (
              <div key={i} className="contents">
                <dt className="whitespace-nowrap text-muted">{pick(fact.label)}</dt>
                <dd className={`m-0 ${MONEY_LABEL.test(fact.label.zh + ' ' + fact.label.en) ? 'font-semibold text-accent' : 'font-medium'}`}>
                  {pick(fact.value)}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {node.supply ? (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-border px-2.5 py-2 text-xs leading-relaxed">
            <SupplyChip level={node.supply.level} />
            <span>{pick(node.supply.note)}</span>
          </div>
        ) : null}
        {node.detail ? <p className="m-0 mt-2.5 text-[12.5px] leading-relaxed text-muted">{pick(node.detail)}</p> : null}
      </div>
    </>,
    document.body,
  )
}

/** 悬停连线时鼠标旁的说明：只写一两句细节（流向什么已由线上的标签说明） */
function EdgeTip({ hover, edges, width }: { hover: { key: string; x: number; y: number }; edges: ChainEdge[]; width: number }) {
  const edge = edges.find((e) => `${e.from}-${e.to}` === hover.key)
  if (!edge) return null
  const W = 280
  const left = hover.x + 14 + W > width ? hover.x - 14 - W : hover.x + 14
  return (
    <div
      className="animate-pop-in pointer-events-none absolute z-20 rounded-lg border border-accent/40 bg-surface px-3 py-2 text-xs leading-relaxed text-muted shadow-lg"
      style={{ left: Math.max(0, left), top: hover.y + 12, width: W }}
    >
      {pick(edge.detail ?? edge.label!)}
    </div>
  )
}
