import type { YearPoint } from '../../../shared/types'
import { formatMoney, formatPct } from '../../lib/format'
import { t } from '../../lib/i18n'

/** 历年营收柱：每年标营收同比和净利率，亏损年份标绿。 */
export function RevenueBars({ annual, currency }: { annual: YearPoint[]; currency: string }) {
  const rows = annual.filter((item) => item.revenue != null)
  if (rows.length < 2) return null
  const max = Math.max(...rows.map((item) => item.revenue ?? 0), 1)
  return (
    <figure className="m-0 mt-5" aria-label={t('company.revenueBars.revenueByYear')}>
      <figcaption className="mb-2 text-xs text-muted">
        {t('company.revenueBars.revenueByYearAnnual')}
      </figcaption>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {rows.map((item, index) => {
          const prev = rows[index - 1]?.revenue
          const growth = prev && item.revenue != null && prev > 0 ? item.revenue / prev - 1 : null
          const margin = item.profit != null && item.revenue ? item.profit / item.revenue : null
          const loss = item.profit != null && item.profit < 0
          return (
            <div key={item.year} className="flex min-w-0 flex-col">
              <div className="flex h-28 items-end border-b border-border">
                <div
                  className="w-full rounded-t bg-accent/80 transition-colors hover:bg-accent"
                  style={{ height: `${((item.revenue ?? 0) / max) * 100}%` }}
                  title={`${item.year} ${t('company.revenueBars.revenue')} ${formatMoney(item.revenue, currency)}`}
                />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <b className="num text-sm font-medium">{item.year}</b>
                {growth != null ? (
                  <span className={`num text-[11px] ${growth >= 0 ? 'text-up' : 'text-down'}`}>
                    {formatPct(growth, true, 0)}
                  </span>
                ) : null}
              </div>
              <span className="num text-xs text-muted">{formatMoney(item.revenue, currency)}</span>
              <span className={`num mt-0.5 text-xs ${loss ? 'text-down' : 'text-muted'}`}>
                {loss ? t('company.revenueBars.loss') : t('company.revenueBars.profit')}
                {formatMoney(loss ? Math.abs(item.profit as number) : item.profit, currency)}
              </span>
              {margin != null && !loss ? (
                <span className="num text-[11px] text-muted">
                  {t('company.revenueBars.netMargin')} {formatPct(margin, false, 0)}
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
    </figure>
  )
}
