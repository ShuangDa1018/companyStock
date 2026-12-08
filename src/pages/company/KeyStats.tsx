import { Card } from '@heroui/react'
import type { Company } from '../../../shared/types'
import { Term } from '../../components/ui/Term'
import { formatMoney, formatMultiple, formatPct, formatPrice, formatYoY } from '../../lib/format'
import { forwardPe, priceSpan } from '../../lib/score'
import { usePeerMedians } from './Peers'
import { useInsight } from './Profile'

type Row = { label: string; value: string; hint?: string; tone?: string }

const signTone = (value: number | null) => (value == null ? undefined : value > 0 ? 'text-up' : value < 0 ? 'text-down' : undefined)

/**
 * 侧栏关键数据：一眼看贵不贵、赚不赚、长不长。
 * 绝对金额（营收、利润）放在“盈利与成长”段落里，这里只放比率，并附同行中位数作参照。
 */
export function KeyStats({ company }: { company: Company }) {
  const span = priceSpan(company)
  const forward = forwardPe(company)
  const medians = usePeerMedians(company)
  const { data: insight } = useInsight(company)
  const peer = (value: string | null) => (value && value !== '—' ? `同行中位 ${value}` : undefined)
  const annualized = company.periodMonths != null && company.periodMonths < 12

  const rows: Row[] = [
    {
      label: '总市值',
      value: formatMoney(company.marketCap, company.currency),
      hint: insight?.rank != null && insight.peerTotal != null ? `同行第 ${insight.rank} / ${insight.peerTotal}` : undefined,
    },
    { label: '市盈率', value: formatMultiple(company.pe), hint: peer(medians ? formatMultiple(medians.pe) : null) },
    { label: forward ? `${forward.year} 预期市盈率` : '预期市盈率', value: formatMultiple(forward?.pe ?? null) },
    { label: '市净率', value: formatMultiple(company.pb) },
    { label: '股息率', value: formatPct(company.dividendYield) },
    {
      label: '净资产收益率',
      value: formatPct(company.roe),
      hint: peer(medians ? formatPct(medians.roe) : null) ?? (annualized ? '已年化' : undefined),
    },
    {
      label: '营收同比',
      value: formatYoY(company.revenueGrowth),
      tone: signTone(company.revenueGrowth),
      hint: peer(medians ? formatYoY(medians.revenueGrowth) : null),
    },
    { label: '利润同比', value: formatYoY(company.profitGrowth), tone: signTone(company.profitGrowth) },
  ].filter((row) => row.value !== '—')

  return (
    <Card>
      <Card.Header className="flex flex-row items-baseline justify-between">
        <Card.Title className="text-sm">关键数据</Card.Title>
        {company.reportName ? <span className="text-[11px] text-muted">{company.reportName}</span> : null}
      </Card.Header>
      <Card.Content>
        <dl className="m-0">
          {rows.map((row) => (
            <div key={row.label} className="border-b border-separator py-2 last:border-0">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs text-muted">
                  <Term label={row.label} />
                </dt>
                <dd className={`num m-0 text-sm ${row.tone ?? ''}`}>{row.value}</dd>
              </div>
              {row.hint ? <p className="num m-0 mt-0.5 text-right text-[11px] text-muted">{row.hint}</p> : null}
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
