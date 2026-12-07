import { Card } from '@heroui/react'
import type { Company } from '../../../shared/types'
import { formatMoney, formatMultiple, formatPct, formatPrice } from '../../lib/format'
import { forwardPe, priceSpan } from '../../lib/score'
import { Term } from '../../components/ui/Term'

/** 侧栏关键数据（TradingView “Key stats”）。 */
export function KeyStats({ company }: { company: Company }) {
  const span = priceSpan(company)
  const forward = forwardPe(company)
  const money = company.reportCurrency || company.currency
  const rows = [
    ['总市值', formatMoney(company.marketCap, company.currency)],
    ['市盈率', formatMultiple(company.pe)],
    [forward ? `${forward.year} 预期市盈率` : '预期市盈率', formatMultiple(forward?.pe ?? null)],
    ['市净率', formatMultiple(company.pb)],
    ['股息率', formatPct(company.dividendYield)],
    ['净资产收益率', formatPct(company.roe)],
    ['营收', formatMoney(company.revenue, money)],
    ['归母净利润', formatMoney(company.profit, money)],
  ].filter(([, value]) => value !== '—')

  return (
    <Card>
      <Card.Header>
        <Card.Title className="text-sm">关键数据</Card.Title>
      </Card.Header>
      <Card.Content>
        <dl className="m-0">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3 border-b border-separator py-2 last:border-0">
              <dt className="text-xs text-muted">
                <Term label={label} />
              </dt>
              <dd className="num m-0 text-sm">{value}</dd>
            </div>
          ))}
        </dl>
        {span ? (
          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>
                <Term label="52 周区间" />
              </span>
              <span className="num text-foreground">{Math.round(span.pos * 100)}%</span>
            </div>
            <div className="relative h-1.5 rounded-full bg-gradient-to-r from-down via-surface-tertiary to-up">
              <span
                className="absolute -top-1 size-3.5 -translate-x-1/2 rounded-full border-2 border-surface bg-foreground"
                style={{ left: `${span.pos * 100}%` }}
                aria-hidden
              />
            </div>
            <div className="num mt-2 flex justify-between text-[11px] text-muted">
              <span>{formatPrice(span.low, company.currency)}</span>
              <span>{formatPrice(span.high, company.currency)}</span>
            </div>
          </div>
        ) : null}
      </Card.Content>
    </Card>
  )
}
