import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { OptionChain, OptionExpiry } from '../../../shared/types'
import { isEn, t } from '../../lib/i18n'
import { optionsPath } from '../../lib/markets'

/**
 * Gamma 墙（Gamma Exposure, GEX）
 * 每档 GEX = Γ × 持仓量 × 100 股 × S² × 1%：标的每变动 1%，做市商为维持对冲要买卖的美元金额。
 * 采用业内常见假设：客户净买认沽、净卖认购 → 做市商认购端正 Gamma、认沽端负 Gamma。
 */

type Scope = 'month' | 'expiry'

type Level = { strike: number; call: number; put: number; callOi: number; putOi: number }

const SQRT_2PI = Math.sqrt(2 * Math.PI)

function bsGamma(S: number, K: number, T: number, r: number, sigma: number): number {
  const v = sigma * Math.sqrt(T)
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / v
  return Math.exp(-0.5 * d1 * d1) / SQRT_2PI / (S * v)
}

const yearsOf = (expiry: OptionExpiry) => Math.max(expiry.days, 0.5) / 365

/** 假设标的价为 S 时全部合约的净 GEX；用来找翻转点 */
function netGexAt(S: number, expiries: OptionExpiry[], r: number): number {
  let total = 0
  for (const expiry of expiries) {
    const T = yearsOf(expiry)
    for (const row of expiry.rows) {
      if (row.call.iv && row.call.openInterest)
        total += bsGamma(S, row.strike, T, r, row.call.iv) * row.call.openInterest
      if (row.put.iv && row.put.openInterest) total -= bsGamma(S, row.strike, T, r, row.put.iv) * row.put.openInterest
    }
  }
  return total * 100 * S * S * 0.01
}

/** 在现价 ±20% 内扫描净 GEX 变号的位置，取离现价最近的一个 */
function findFlip(spot: number, expiries: OptionExpiry[], r: number): number | null {
  const steps = 160
  let best: number | null = null
  let prevS = spot * 0.8
  let prev = netGexAt(prevS, expiries, r)
  for (let i = 1; i <= steps; i++) {
    const S = spot * (0.8 + (0.4 * i) / steps)
    const value = netGexAt(S, expiries, r)
    if (prev === 0 || Math.sign(value) !== Math.sign(prev)) {
      const cross = prevS + ((S - prevS) * Math.abs(prev)) / (Math.abs(prev) + Math.abs(value) || 1)
      if (best == null || Math.abs(cross - spot) < Math.abs(best - spot)) best = cross
    }
    prevS = S
    prev = value
  }
  return best
}

function money(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '−' : value > 0 ? '+' : ''
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`
  return `${sign}$${abs.toFixed(0)}`
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const strikeText = (strike: number) => strike.toFixed(strike % 1 ? 1 : 0)
const MAX_ROWS = 36

export function GammaWall({ chain, expiry, spot }: { chain: OptionChain; expiry: OptionExpiry; spot: number }) {
  const [scope, setScope] = useState<Scope>('month')
  const [hover, setHover] = useState<number | null>(null)
  const expiries = useMemo(() => (scope === 'month' ? chain.expiries : [expiry]), [scope, chain.expiries, expiry])

  const model = useMemo(() => {
    const byStrike = new Map<number, Level>()
    const unit = 100 * spot * spot * 0.01
    for (const item of expiries) {
      for (const row of item.rows) {
        const level = byStrike.get(row.strike) ?? { strike: row.strike, call: 0, put: 0, callOi: 0, putOi: 0 }
        level.call += (row.call.gamma ?? 0) * (row.call.openInterest ?? 0) * unit
        level.put -= (row.put.gamma ?? 0) * (row.put.openInterest ?? 0) * unit
        level.callOi += row.call.openInterest ?? 0
        level.putOi += row.put.openInterest ?? 0
        byStrike.set(row.strike, level)
      }
    }
    const all = [...byStrike.values()].filter((level) => level.call || level.put)
    const near = all.filter((level) => Math.abs(level.strike / spot - 1) <= 0.2)
    const callWall = near.reduce<Level | null>((best, level) => (!best || level.call > best.call ? level : best), null)
    const putWall = near.reduce<Level | null>((best, level) => (!best || level.put < best.put ? level : best), null)
    const net = all.reduce((sum, level) => sum + level.call + level.put, 0)
    const flip = findFlip(spot, expiries, chain.rate)

    // 画图窗口：必须覆盖现价、两面墙和翻转点，各留 3 档余量；不足 MAX_ROWS 档时向两侧补齐
    const sorted = [...near].sort((a, b) => a.strike - b.strike)
    const indexOf = (price: number) => {
      let best = 0
      sorted.forEach((level, i) => {
        if (Math.abs(level.strike - price) < Math.abs(sorted[best].strike - price)) best = i
      })
      return best
    }
    const keys = [spot, callWall?.strike, putWall?.strike, flip].filter((value): value is number => value != null)
    let rows: Level[] = []
    if (sorted.length) {
      const marks = keys.map(indexOf)
      let lo = Math.max(0, Math.min(...marks) - 3)
      let hi = Math.min(sorted.length - 1, Math.max(...marks) + 3)
      while (hi - lo + 1 < MAX_ROWS && (lo > 0 || hi < sorted.length - 1)) {
        if (lo > 0) lo--
        if (hi < sorted.length - 1 && hi - lo + 1 < MAX_ROWS) hi++
      }
      rows = sorted.slice(lo, hi + 1).reverse() // 行权价从高到低（价格阶梯）
    }
    const max = Math.max(1, ...rows.map((level) => Math.max(level.call, -level.put)))
    return { rows, max, net, callWall, putWall, flip }
  }, [expiries, spot, chain.rate])

  const { rows, max, net, callWall, putWall, flip } = model
  const shown = rows.find((level) => level.strike === hover) ?? null
  const positive = net >= 0

  // 现价线、翻转线插在第一个低于它的行之前
  const markerBefore = (index: number, value: number | null) =>
    value != null && rows[index].strike < value && (index === 0 || rows[index - 1].strike >= value)

  // term 是英文术语，中文模式注在名称旁
  const cards = [
    {
      label: t('options.gammaWall.card.netGex'),
      term: 'Net GEX',
      value: money(net),
      hint: positive
        ? t('options.gammaWall.positiveGammaDealersSell')
        : t('options.gammaWall.negativeGammaDealerHedging'),
      tone: positive ? 'text-up' : 'text-down',
    },
    {
      label: t('options.gammaWall.card.callWall'),
      term: 'Call Wall',
      value: callWall ? strikeText(callWall.strike) : '—',
      hint: t('options.gammaWall.strikeWithMostCall'),
    },
    {
      label: t('options.gammaWall.card.putWall'),
      term: 'Put Wall',
      value: putWall ? strikeText(putWall.strike) : '—',
      hint: t('options.gammaWall.strikeWithMostPut'),
    },
    {
      label: t('options.gammaWall.card.zeroGamma'),
      term: 'Zero Gamma',
      value: flip == null ? '—' : flip.toFixed(2),
      hint:
        flip == null
          ? t('options.gammaWall.netGammaDoesntChange')
          : spot >= flip
            ? t('options.gammaWall.priceAbovePositiveGamma', { value: (((spot - flip) / flip) * 100).toFixed(1) })
            : t('options.gammaWall.priceBelowNegativeGamma', { value: (((flip - spot) / flip) * 100).toFixed(1) }),
    },
  ]

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 text-xs" role="group" aria-label={t('options.gammaWall.scope')}>
          {(
            [
              [
                'month',
                t('options.gammaWall.allExpirationsMonth', { length: chain.expiries.length }),
              ],
              [
                'expiry',
                t('options.gammaWall.expiryOnly', {
                  month: Number(expiry.date.slice(5, 7)),
                  day: Number(expiry.date.slice(8)),
                  monthShort: MONTH_SHORT[Number(expiry.date.slice(5, 7)) - 1],
                }),
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={scope === key}
              onClick={() => setScope(key)}
              className={[
                'cursor-pointer rounded-md border px-2.5 py-1 transition-colors',
                scope === key
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border bg-transparent text-muted hover:text-foreground',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
        <Link to={optionsPath.learn('gamma-exposure')} className="text-xs text-link no-underline hover:underline">
          {t('options.gammaWall.whatGammaExposure')}
        </Link>
      </div>

      <dl className="m-0 mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.term} className="bg-surface px-4 py-3">
            <dt className="text-xs text-muted">
              {card.label}
              {isEn() ? null : <span className="ml-1.5 font-mono text-[10px] opacity-70">{card.term}</span>}
            </dt>
            <dd className={`num m-0 mt-1 text-xl font-semibold ${card.tone ?? ''}`}>{card.value}</dd>
            <dd className="m-0 mt-0.5 text-[11px] text-muted">{card.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="panel mt-3 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-down" aria-hidden />
              {t('options.gammaWall.putGammaNegative')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-up" aria-hidden />
              {t('options.gammaWall.callGammaPositive')}
            </span>
          </span>
          {/* 悬停读数：TradingView 式固定位置读数，不遮挡图形 */}
          <span className="num min-h-4 text-foreground">
            {shown
              ? t('options.gammaWall.strikeCallsOiPuts', { strike: strikeText(shown.strike), call: money(shown.call), value: shown.callOi.toLocaleString('en-US'), put: money(shown.put), value2: shown.putOi.toLocaleString('en-US'), call2: money(shown.call + shown.put) })
              : t('options.gammaWall.hoverOverStrikeSee')}
          </span>
        </div>

        <div
          role="img"
          aria-label={t('options.gammaWall.gammaExposureByStrike', { symbol: chain.symbol })}
          onMouseLeave={() => setHover(null)}
        >
          {rows.map((level, index) => (
            <Fragment key={level.strike}>
              {markerBefore(index, spot) ? (
                <Marker label={`${t('options.gammaWall.price')} ${spot.toFixed(2)}`} tone="accent" />
              ) : null}
              {markerBefore(index, flip) ? (
                <Marker label={`${t('options.gammaWall.zeroGamma')} ${flip?.toFixed(2)}`} tone="muted" />
              ) : null}
              <div
                className={`grid grid-cols-[1fr_56px_1fr] items-center gap-0 rounded ${hover === level.strike ? 'bg-surface-secondary' : ''}`}
                onMouseEnter={() => setHover(level.strike)}
              >
                <div className="flex h-5 items-center justify-end pr-1">
                  <div className="animate-grow-x h-2.5 origin-right rounded-l bg-down" style={{ width: `${(-level.put / max) * 82}%` }} />
                </div>
                <div className="num relative text-center text-[11px] text-muted">{strikeText(level.strike)}</div>
                <div className="relative flex h-5 items-center pl-1">
                  <div className="animate-grow-x h-2.5 rounded-r bg-up" style={{ width: `${(level.call / max) * 82}%` }} />
                  {level === callWall || level === putWall ? (
                    <span className="absolute right-0 rounded bg-surface-secondary px-1.5 text-[10px] font-medium text-foreground">
                      {level === callWall ? t('options.gammaWall.callWall') : t('options.gammaWall.putWall')}
                    </span>
                  ) : null}
                </div>
              </div>
            </Fragment>
          ))}
          {rows.length && spot < rows[rows.length - 1].strike ? (
            <Marker label={`${t('options.gammaWall.price')} ${spot.toFixed(2)}`} tone="accent" />
          ) : null}
        </div>
      </div>

      <p className="m-0 mt-3 text-xs leading-relaxed text-muted">
        {t('options.gammaWall.gexPerStrikeGamma')}
      </p>
    </div>
  )
}

function Marker({ label, tone }: { label: string; tone: 'accent' | 'muted' }) {
  const line = tone === 'accent' ? 'bg-accent' : 'border-t border-dashed border-muted bg-transparent'
  const tag = tone === 'accent' ? 'bg-accent text-accent-foreground' : 'border border-border bg-surface text-muted'
  return (
    <div className="relative h-4" aria-hidden>
      <div className={`absolute inset-x-0 top-1/2 h-px ${line}`} />
      <span
        className={`num absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded px-1.5 text-[10px] font-semibold ${tag}`}
      >
        {label}
      </span>
    </div>
  )
}
