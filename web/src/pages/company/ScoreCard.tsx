import { Card, Chip } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Company } from '../../../shared/types'
import { useAuth } from '../../lib/auth'
import { reportNameText } from '../../lib/format'
import { t } from '../../lib/i18n'
import { unlockLink } from '../../lib/membership'
import { FACTOR_ANCHOR } from '../../lib/narrative'
import { effectiveWeight, type ScoreResult } from '../../lib/score'
import { GiftNote } from '../../components/GiftNote'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

/** 评分依据自动轮播的间隔 */
const ROTATE_MS = 4000

/**
 * 侧栏评分卡：总分、结论（点击看各档含义）、六项分数画成六边形雷达图。
 * 评分依据做成轮播：横向滑动切换，带左右箭头和圆点，触屏可左右滑；悬停雷达图标签或条目也会滑到对应一页。
 * 鼠标不在卡片上时每 4 秒自动翻到下一页，鼠标移入或键盘聚焦时暂停。系统开了“减少动态效果”就不自动轮播、也不做滑动动画。
 */
export function ScoreCard({ result, company }: { result: ScoreResult; company: Company }) {
  const ids = result.factors.map((factor) => factor.id)
  const [open, setOpen] = useState<string | null>(ids[0] ?? null)
  const [paused, setPaused] = useState(false)
  const idKey = ids.join(',')
  useEffect(() => {
    const list = idKey ? idKey.split(',') : []
    if (paused || list.length < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      setOpen((current) => list[(list.indexOf(current ?? '') + 1) % list.length])
    }, ROTATE_MS)
    return () => clearInterval(timer)
  }, [paused, idKey])
  const index = Math.max(0, ids.findIndex((id) => id === open))
  const go = (step: number) => {
    if (ids.length) setOpen(ids[(index + step + ids.length) % ids.length])
  }
  const touchX = useRef<number | null>(null)
  const active = result.factors.filter((factor) => factor.score != null).length
  const basis = [
    company.reportName ? t('company.scoreCard.report', { reportName: reportNameText(company.reportName) ?? company.reportName }) : '',
    company.quoteTime ? t('company.scoreCard.quote', { value: company.quoteTime.slice(0, 10) }) : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
      }}
    >
      <Card.Header className="flex flex-row items-center justify-between gap-3">
        <p className="m-0 flex items-baseline gap-2.5">
          <span className="text-sm font-medium">{t('company.scoreCard.buyScore')}</span>
          <span className="num text-2xl font-semibold leading-none tracking-tight">{result.score ?? '—'}</span>
        </p>
        {/* 点结论跳到方法页的“从分数到结论”，看每档的含义 */}
        <Link to="/method#verdict" className="no-underline transition-opacity hover:opacity-80">
          <Chip color={TONE[result.tone]} variant="soft" size="lg" className="cursor-pointer">
            {result.verdict}
          </Chip>
        </Link>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <Radar
          axes={result.factors.map((factor) => ({ id: factor.id, label: factor.name, score: factor.score }))}
          active={open}
          onSelect={setOpen}
        />
        <ul className="m-0 grid list-none grid-cols-2 gap-1 p-0">
          {result.factors.map((factor) => {
            const weight = effectiveWeight(result.factors, factor.id)
            const on = open === factor.id
            return (
              <li key={factor.id}>
                <button
                  type="button"
                  aria-expanded={on}
                  onMouseEnter={() => setOpen(factor.id)}
                  onFocus={() => setOpen(factor.id)}
                  onClick={() => setOpen(factor.id)}
                  className={`flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-md border-0 bg-transparent px-2 py-1 text-left text-sm text-foreground transition-colors hover:bg-surface-secondary ${on ? 'bg-surface-secondary' : ''}`}
                  title={
                    factor.score == null
                      ? t('company.scoreCard.notScored')
                      : t('company.scoreCard.weight', { weight: Math.round(weight * 100) })
                  }
                >
                  <span className="truncate">{factor.name}</span>
                  <b className={`num font-medium ${toneText(factor.score)}`}>{factor.score ?? '—'}</b>
                </button>
              </li>
            )
          })}
        </ul>
        {/* 评分依据轮播：所有页排成一行、整体平移；各页等高（取最高的一页），切换时卡片不跳动 */}
        <div role="region" aria-roledescription="carousel" aria-label={t('company.scoreCard.basis')}>
          <div
            className="overflow-hidden rounded-lg border border-border bg-surface-secondary"
            onTouchStart={(event) => (touchX.current = event.touches[0].clientX)}
            onTouchEnd={(event) => {
              if (touchX.current == null) return
              const dx = event.changedTouches[0].clientX - touchX.current
              touchX.current = null
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
            }}
          >
            <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
              {result.factors.map((factor, i) => {
                const weight = effectiveWeight(result.factors, factor.id)
                const anchor = factor.score == null ? null : `#${FACTOR_ANCHOR[factor.id] ?? factor.id}`
                const on = i === index
                return (
                  <div
                    key={factor.id}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} / ${result.factors.length}`}
                    aria-hidden={!on}
                    className="w-full shrink-0 p-3 text-xs leading-relaxed text-foreground/85"
                  >
                    <p className="m-0 mb-1 flex items-baseline justify-between gap-2 font-medium text-foreground">
                      <span>
                        {factor.name}
                        {factor.score != null ? (
                          <span className={`num ml-2 ${toneText(factor.score)}`}>{t('company.scoreCard.pts', { score: factor.score })}</span>
                        ) : null}
                      </span>
                      <span className="text-[11px] font-normal text-muted">
                        {factor.score == null
                          ? t('company.scoreCard.notScored')
                          : t('company.scoreCard.weight', { weight: Math.round(weight * 100) })}
                      </span>
                    </p>
                    <p className="m-0">{factor.note}</p>
                    {anchor ? (
                      <a href={anchor} tabIndex={on ? undefined : -1} className="mt-2 inline-block text-link no-underline hover:underline">
                        {t('company.scoreCard.seeDataReport')}
                      </a>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
          {ids.length > 1 ? (
            <div className="mt-2 flex items-center justify-between gap-2">
              <CarouselArrow dir={-1} label={t('company.scoreCard.prev')} onClick={() => go(-1)} />
              <div className="flex items-center gap-1.5">
                {result.factors.map((factor, i) => (
                  <button
                    key={factor.id}
                    type="button"
                    aria-label={factor.name}
                    aria-current={i === index}
                    onClick={() => setOpen(factor.id)}
                    className={`h-1.5 cursor-pointer rounded-full border-0 p-0 transition-all duration-300 ${
                      i === index ? 'w-5 bg-accent' : 'w-1.5 bg-foreground/20 hover:bg-foreground/40'
                    }`}
                  />
                ))}
              </div>
              <CarouselArrow dir={1} label={t('company.scoreCard.next')} onClick={() => go(1)} />
            </div>
          ) : null}
        </div>
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          {t('company.scoreCard.itemsScoredHoverOr', { active, length: result.factors.length, value: basis ? ` · ${basis}` : '' })}{' '}
          <Link to="/method" className="text-link no-underline hover:underline">
            {t('company.scoreCard.howScoreWorks')}
          </Link>
        </p>
      </Card.Content>
    </Card>
  )
}

function CarouselArrow({ dir, label, onClick }: { dir: 1 | -1; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-6 cursor-pointer place-items-center rounded-full border border-border bg-transparent p-0 text-muted transition-colors hover:border-accent/60 hover:text-accent"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

/** 分数对应的颜色：≥66 绿、<45 红、其余黄；没评分为灰 */
function toneText(score: number | null): string {
  if (score == null) return 'text-muted'
  return score >= 66 ? 'text-success' : score < 45 ? 'text-danger' : 'text-warning'
}
function toneFill(score: number | null): string {
  if (score == null) return 'fill-muted'
  return score >= 66 ? 'fill-success' : score < 45 ? 'fill-danger' : 'fill-warning'
}

type Axis = { id: string; label: string; score: number | null }

// 雷达图的画布（SVG 逻辑坐标），按容器宽度等比缩放
const RW = 300
const RH = 252
const CX = RW / 2
const CY = 128
const R = 86
const RINGS = [20, 40, 60, 80, 100]

/** 第 i 根轴（从正上方开始顺时针）上、分数为 value 的点 */
function point(i: number, n: number, value: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n
  const r = (R * value) / 100
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)]
}
const pathOf = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/**
 * 六边形雷达图：每根轴一个维度，0–100 分；背景是 20/40/60/80/100 五圈网格。
 * 没评分的维度按 0 画、顶点空心，标签显示“—”。点顶点或标签选中该维度。
 */
function Radar({
  axes,
  active,
  onSelect,
  ghost = false,
}: {
  axes: Axis[]
  active?: string | null
  onSelect?: (id: string) => void
  ghost?: boolean
}) {
  const n = axes.length
  if (n < 3) return null
  const shape = axes.map((axis, i) => point(i, n, axis.score ?? 0))
  return (
    <svg viewBox={`0 0 ${RW} ${RH}`} className="block w-full select-none" role="img" aria-label={axes.map((a) => `${a.label} ${a.score ?? '—'}`).join('，')}>
      {/* 网格：同心多边形 + 轴线 */}
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={pathOf(axes.map((_, i) => point(i, n, ring)))}
          className={`fill-none ${ring === 100 ? 'stroke-foreground/25' : 'stroke-foreground/10'}`}
          strokeWidth={1}
        />
      ))}
      {axes.map((axis, i) => {
        const [x, y] = point(i, n, 100)
        return <line key={axis.id} x1={CX} y1={CY} x2={x} y2={y} className="stroke-foreground/10" strokeWidth={1} />
      })}
      {/* 60 分参考线的刻度 */}
      <text x={CX + 3} y={point(0, n, 60)[1] + 3} className="fill-muted text-[8px]">
        60
      </text>
      {/* 分数形状 */}
      <polygon points={pathOf(shape)} className="fill-accent/25 stroke-accent" strokeWidth={2} strokeLinejoin="round" />
      {axes.map((axis, i) => {
        const [x, y] = shape[i]
        const on = active === axis.id
        return (
          <circle
            key={axis.id}
            cx={x}
            cy={y}
            r={on ? 5 : 3.5}
            className={axis.score == null ? 'fill-background stroke-muted' : `${toneFill(axis.score)} stroke-background`}
            strokeWidth={1.5}
          />
        )
      })}
      {/* 标签：维度名 + 分数，放在轴外侧；可点击 */}
      {axes.map((axis, i) => {
        const [x, y] = point(i, n, 100)
        const dx = x - CX
        const anchor = Math.abs(dx) < 1 ? 'middle' : dx > 0 ? 'start' : 'end'
        const ox = Math.abs(dx) < 1 ? 0 : dx > 0 ? 8 : -8
        const top = y < CY - 1
        const bottom = y > CY + 1 && Math.abs(dx) < 1
        const ly = top && Math.abs(dx) < 1 ? y - 22 : bottom ? y + 14 : y - 4
        const on = active === axis.id
        return (
          <g
            key={axis.id}
            onClick={onSelect ? () => onSelect(axis.id) : undefined}
            onMouseEnter={onSelect ? () => onSelect(axis.id) : undefined}
            className={onSelect ? 'cursor-pointer' : undefined}
            role={onSelect ? 'button' : undefined}
            aria-label={onSelect ? `${axis.label} ${axis.score ?? '—'}` : undefined}
          >
            <text x={x + ox} y={ly} textAnchor={anchor} className={`text-[11px] ${on ? 'fill-accent font-semibold' : 'fill-foreground/80'}`}>
              {axis.label}
            </text>
            <text
              x={x + ox}
              y={ly + 13}
              textAnchor={anchor}
              className={`num text-[12px] font-semibold ${ghost ? 'fill-muted' : toneFill(axis.score)}`}
            >
              {axis.score ?? '—'}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** 示意用的假分数，只在模糊层下面出现，不是任何公司的真实数据 */
const GHOST = [72, 58, 81, 64, 47, 69]

/** 非会员看到的评分卡：标题照常显示，下面整块重度模糊；模糊层里只有假占位，不渲染真实分数、结论和单项。 */
export function LockedScoreCard() {
  const { user } = useAuth()
  const unlock = unlockLink(user, window.location.pathname)
  return (
    <Card>
      <Card.Header className="flex flex-row items-center justify-between gap-3">
        <span className="text-sm font-medium">{t('company.scoreCard.buyScore')}</span>
        <Chip color="warning" variant="soft" size="sm">
          {t('company.scoreCard.lockedTitle')}
        </Chip>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <div className="relative">
          <div aria-hidden className="pointer-events-none flex select-none flex-col gap-3 blur-[6px]">
            <div className="flex items-center justify-between">
              <span className="num text-3xl font-semibold">68</span>
              <span className="h-7 w-16 rounded-full bg-success/30" />
            </div>
            <Radar ghost axes={GHOST.map((score, i) => ({ id: String(i), label: '· · ·', score }))} />
          </div>
          <div className="absolute inset-0 grid place-items-center p-2">
            <div className="rounded-xl border border-border bg-[var(--overlay)] px-4 py-4 text-center shadow-lg">
              <span className="mx-auto grid size-9 place-items-center rounded-full bg-warning/15 text-warning" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <p className="m-0 mt-2 text-xs leading-relaxed text-muted">{t('company.scoreCard.lockedHint')}</p>
              <Link to={unlock.to} className={`${unlock.className} mt-3 px-5 py-2 text-sm`}>
                {unlock.label}
              </Link>
              <GiftNote text={unlock.gift} className="mt-2.5" />
            </div>
          </div>
        </div>
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          {t('company.scoreCard.lockedInvite')}{' '}
          <Link to="/method" className="text-link no-underline hover:underline">
            {t('company.scoreCard.howScoreWorks')}
          </Link>
        </p>
      </Card.Content>
    </Card>
  )
}
