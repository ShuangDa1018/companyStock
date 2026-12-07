import type { YearPoint } from '../../../shared/types'
import { formatMoney } from '../../lib/format'

/** 历年营收柱 + 利润（亏损标绿）。 */
export function RevenueBars({ annual, currency }: { annual: YearPoint[]; currency: string }) {
  const rows = annual.filter((item) => item.revenue != null)
  if (rows.length < 2) return null
  const max = Math.max(...rows.map((item) => item.revenue ?? 0), 1)
  return (
    <figure className="m-0 mt-5" aria-label="历年营收">
      <figcaption className="mb-2 text-xs text-muted">历年营收 · 年报</figcaption>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {rows.map((item) => (
          <div key={item.year} className="flex min-w-0 flex-col">
            <div className="flex h-28 items-end border-b border-border">
              <div
                className="w-full rounded-t bg-accent/80 transition-colors hover:bg-accent"
                style={{ height: `${((item.revenue ?? 0) / max) * 100}%` }}
                title={`${item.year} 营收 ${formatMoney(item.revenue, currency)}`}
              />
            </div>
            <b className="num mt-1.5 text-sm font-medium">{item.year}</b>
            <span className="num text-xs text-muted">{formatMoney(item.revenue, currency)}</span>
            <span className={`num mt-0.5 text-xs ${item.profit != null && item.profit < 0 ? 'text-down' : 'text-muted'}`}>
              利润 {formatMoney(item.profit, currency)}
            </span>
          </div>
        ))}
      </div>
    </figure>
  )
}
