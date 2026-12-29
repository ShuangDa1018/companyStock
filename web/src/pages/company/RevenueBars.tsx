import type { SegmentGroup, YearPoint } from '../../../shared/types'
import { segmentName } from '../../lib/english'
import { currencyName, formatAmount, formatPct } from '../../lib/format'
import { isEn, t } from '../../lib/i18n'

/** 表格里的金额：大数去掉小数，读起来不挤 */
function compact(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (!isEn() && abs >= 1e10 && abs < 1e12) return `${sign}${Math.round(abs / 1e8)}亿`
  if (isEn() && abs >= 1e10 && abs < 1e12) return `${sign}${Math.round(abs / 1e9)}B`
  return formatAmount(value)
}

/**
 * 盈利与成长：历年营收柱，净利润叠在柱子里（两者之比就是净利率），
 * 下面按年份对齐一张小表；有地区披露时再列收入地区。
 */
export function RevenueBars({ annual, currency, region }: { annual: YearPoint[]; currency: string; region?: SegmentGroup | null }) {
  const rows = annual.filter((item) => item.revenue != null)
  if (rows.length < 2) return null
  const max = Math.max(...rows.map((item) => item.revenue ?? 0), 1)
  const unit = currencyName(currency)
  const cols = { gridTemplateColumns: `4.5rem repeat(${rows.length}, minmax(0, 1fr))` }

  const growth = rows.map((item, index) => {
    const prev = rows[index - 1]?.revenue
    return prev && item.revenue != null && prev > 0 ? item.revenue / prev - 1 : null
  })
  const margin = rows.map((item) => (item.profit != null && item.revenue ? item.profit / item.revenue : null))

  const tableRows: { label: string; cells: { text: string; tone?: string }[] }[] = [
    { label: t('company.revenueBars.revenue'), cells: rows.map((item) => ({ text: compact(item.revenue) })) },
    {
      label: t('company.revenueBars.yoy'),
      cells: growth.map((g) => ({ text: g == null ? '—' : formatPct(g, true, 0), tone: g == null ? 'text-muted' : g >= 0 ? 'text-up' : 'text-down' })),
    },
    {
      label: t('company.revenueBars.netProfit'),
      cells: rows.map((item) => ({ text: compact(item.profit), tone: item.profit != null && item.profit < 0 ? 'text-down' : undefined })),
    },
    { label: t('company.revenueBars.netMargin'), cells: margin.map((m) => ({ text: m == null ? '—' : formatPct(m, false, 0) })) },
  ]

  const regions = (region?.items ?? []).filter((item) => !item.sub && item.ratio > 0)
  const top = Math.max(...regions.map((item) => item.ratio), 0.01)

  return (
    <div className="flex flex-col gap-8">
      <figure className="m-0" aria-label={t('company.revenueBars.revenueByYear')}>
        <div className="mb-2 flex items-center justify-end gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-accent/35" />
            {t('company.revenueBars.revenue')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-accent" />
            {t('company.revenueBars.netProfit')}
          </span>
          {unit ? <span>{t('company.revenueBars.unit', { unit })}</span> : null}
        </div>

        {/* 柱：外层营收，内层净利润（亏损年份不画内层） */}
        <div className="grid" style={cols}>
          <div />
          {rows.map((item, i) => {
            const h = ((item.revenue ?? 0) / max) * 100
            const p = item.profit != null && item.profit > 0 && item.revenue ? (item.profit / item.revenue) * 100 : 0
            return (
              <div key={item.year} className="flex h-40 items-end justify-center border-b border-border px-1.5">
                <div
                  className="animate-grow-y relative w-full max-w-16 rounded-t bg-accent/35"
                  style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
                  title={`${item.year}`}
                >
                  <div className="absolute inset-x-0 bottom-0 bg-accent" style={{ height: `${p}%` }} />
                </div>
              </div>
            )
          })}
        </div>

        {/* 年份 + 数据表，列和柱子对齐 */}
        <div className="num grid text-xs" style={cols}>
          <div />
          {rows.map((item) => (
            <div key={item.year} className="py-1.5 text-center font-medium">
              {item.year}
            </div>
          ))}
          {tableRows.map((row) => [
            <div key={`${row.label}-l`} className="border-t border-separator py-1.5 text-muted">
              {row.label}
            </div>,
            ...row.cells.map((cell, i) => (
              <div key={`${row.label}-${i}`} className={`border-t border-separator py-1.5 text-center ${cell.tone ?? ''}`}>
                {cell.text}
              </div>
            )),
          ])}
        </div>
      </figure>

      {regions.length ? (
        <section>
          <h3 className="m-0 mb-2 text-sm font-semibold">{t('company.revenueBars.byRegion')}</h3>
          <div className="num grid grid-cols-[minmax(6rem,10rem)_1fr_3.5rem_5.5rem] items-center text-xs">
            {regions.map((item) => [
              <div key={`${item.name}-n`} className="truncate border-t border-separator py-1.5 font-sans">
                {segmentName(item.name)}
              </div>,
              <div key={`${item.name}-b`} className="flex h-full items-center border-t border-separator px-3">
                <div className="animate-grow-x h-1.5 rounded-full bg-accent" style={{ width: `${(item.ratio / top) * 100}%` }} />
              </div>,
              <div key={`${item.name}-r`} className="border-t border-separator py-1.5 text-right">
                {formatPct(item.ratio, false, 0)}
              </div>,
              <div key={`${item.name}-v`} className="border-t border-separator py-1.5 text-right text-muted">
                {compact(item.revenue)}
              </div>,
            ])}
          </div>
        </section>
      ) : null}
    </div>
  )
}
