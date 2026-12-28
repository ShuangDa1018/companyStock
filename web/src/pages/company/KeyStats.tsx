import { Card } from '@heroui/react'
import type { Company } from '../../../shared/types'
import { Term } from '../../components/ui/Term'
import { formatMoney, formatMultiple, formatPct, formatPrice, formatRatio, formatYoY, reportNameText } from '../../lib/format'
import { t } from '../../lib/i18n'
import { forwardPe, priceSpan } from '../../lib/score'
import { useInsight } from './Profile'

type Row = { label: string; value: string; hint?: string; tone?: string }

/**
 * 侧栏关键数据：所有通用财务指标集中在这里，一列到底、不分小标题，正文只留结论、对手对比和图。
 */
export function KeyStats({ company: c }: { company: Company }) {
  const span = priceSpan(c)
  const { data: insight } = useInsight(c)
  const money = c.reportCurrency || c.currency
  const forward = forwardPe(c)
  const annualized = c.periodMonths != null && c.periodMonths < 12
  const altPe = c.peDynamic != null && c.pe != null && Math.abs(c.peDynamic - c.pe) >= 0.3 ? formatMultiple(c.peDynamic) : '—'
  const tone = (v: number | null) => (v == null ? undefined : v > 0 ? 'text-up' : v < 0 ? 'text-down' : undefined)

  const rows: Row[] = [
    {
      label: t('company.keyStats.marketCap'),
      value: formatMoney(c.marketCap, c.currency),
      hint:
        insight?.board?.code === 'rivals' && insight.rank != null && insight.peerTotal != null
          ? t('company.keyStats.peers', { rank: insight.rank, peerTotal: insight.peerTotal })
          : undefined,
    },
    { label: t('company.sections.pETtm'), value: formatMultiple(c.pe) },
    { label: t('company.sections.pEAnnualized'), value: altPe },
    {
      label: forward ? t('company.sections.forwardPE', { year: forward.year }) : t('company.sections.forwardPE2'),
      value: formatMultiple(forward?.pe ?? null),
    },
    { label: t('company.sections.pB'), value: formatMultiple(c.pb) },
    { label: t('company.sections.eps'), value: c.eps == null ? '—' : formatPrice(c.eps, money) },
    { label: t('company.sections.bookValueShare'), value: c.bps == null ? '—' : formatPrice(c.bps, money) },
    { label: t('company.sections.dividendYield'), value: formatPct(c.dividendYield) },

    { label: t('company.sections.revenue'), value: formatMoney(c.revenue, money) },
    { label: t('company.sections.netIncome'), value: formatMoney(c.profit, money) },
    { label: t('company.sections.revenueYoy'), value: formatYoY(c.revenueGrowth), tone: tone(c.revenueGrowth) },
    { label: t('company.sections.earningsYoy'), value: formatYoY(c.profitGrowth), tone: tone(c.profitGrowth) },
    { label: t('company.sections.grossMargin'), value: formatPct(c.grossMargin) },
    { label: t('company.sections.netMargin'), value: formatPct(c.netMargin) },
    { label: annualized ? t('company.sections.roeAnnualized') : t('company.sections.roe'), value: formatPct(c.roe) },
    { label: annualized ? t('company.sections.roaAnnualized') : t('company.sections.roa'), value: formatPct(c.roa) },

    { label: t('company.sections.debtAssets'), value: formatPct(c.debtAsset) },
    { label: t('company.sections.currentRatio'), value: formatRatio(c.currentRatio) },
    { label: t('company.sections.quickRatio'), value: formatRatio(c.quickRatio) },
    { label: t('company.sections.operatingCashFlow'), value: formatMoney(c.operatingCashflow, money) },
    { label: t('company.sections.cashAtPeriodEnd'), value: formatMoney(c.cash, money) },
  ].filter((row) => row.value && row.value !== '—')

  return (
    <Card>
      <Card.Header className="flex flex-row items-baseline justify-between">
        <Card.Title className="text-sm">{t('company.keyStats.keyStats')}</Card.Title>
        {c.reportName ? <span className="text-[11px] text-muted">{reportNameText(c.reportName)}</span> : null}
      </Card.Header>
      <Card.Content>
        <dl className="m-0">
          {rows.map((row) => (
            <div key={row.label} className="border-b border-separator py-1.5 last:border-0">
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
                <Term label={t('company.keyStats.52WeekRange')} />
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
              <span>{formatPrice(span.low, c.currency)}</span>
              <span>{formatPrice(span.high, c.currency)}</span>
            </div>
          </div>
        ) : null}
      </Card.Content>
    </Card>
  )
}
