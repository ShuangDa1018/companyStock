import { formatPct } from '../../lib/format'

export type Trend = 'up' | 'down' | 'flat'

export function trendOf(value: number | null | undefined): Trend {
  if (value == null || !Number.isFinite(value) || value === 0) return 'flat'
  return value > 0 ? 'up' : 'down'
}

export const TREND_TEXT: Record<Trend, string> = {
  up: 'text-up',
  down: 'text-down',
  flat: 'text-flat',
}

const TREND_BADGE: Record<Trend, string> = {
  up: 'bg-up/12 text-up',
  down: 'bg-down/12 text-down',
  flat: 'bg-default text-muted',
}

/** 涨跌幅。badge 形态是 TradingView 列表里那种带底色的小块。 */
export function Change({
  value,
  badge = false,
  className = '',
}: {
  value: number | null | undefined
  badge?: boolean
  className?: string
}) {
  const trend = trendOf(value)
  const text = formatPct(value ?? null, true, 2)
  if (badge) {
    return (
      <span className={`num inline-flex rounded px-1.5 py-0.5 text-xs font-medium ${TREND_BADGE[trend]} ${className}`}>
        {text}
      </span>
    )
  }
  return <span className={`num ${TREND_TEXT[trend]} ${className}`}>{text}</span>
}
