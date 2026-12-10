import { Chip } from '@heroui/react'
import { Link } from 'react-router-dom'
import type { Company } from '../../../shared/types'
import { Change, TREND_TEXT, trendOf } from '../../components/ui/Change'
import { companyName, exchangeName, useUsEnglish } from '../../lib/english'
import { currencyName, formatPrice, marketStatus, websiteHref } from '../../lib/format'
import { isEn, t } from '../../lib/i18n'
import { optionsPath } from '../../lib/markets'

/** TradingView 式标的头：左侧身份，右侧大号现价与涨跌。 */
export function SymbolHeader({ company }: { company: Company }) {
  const status = marketStatus(company.kind, company.quoteTime)
  const trend = trendOf(company.changePercent)
  const live = status === t('company.symbolHeader.open')
  const en = useUsEnglish(company)
  const name = companyName(company, en)
  const industry = isEn() && company.kind === 'US' ? (en?.industry ?? company.industry) : company.industry

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
          {name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <h1 className="m-0 truncate text-2xl font-semibold tracking-tight sm:text-3xl">{name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span className="num font-medium text-foreground">{company.code}</span>
            <Chip size="sm" variant="secondary">
              {exchangeName(company.exchange)}
            </Chip>
            {industry ? (
              <Chip size="sm" variant="secondary">
                {industry}
              </Chip>
            ) : null}
            {isEn() ? null : company.englishName ? (
              <span className="hidden truncate md:inline">{company.englishName}</span>
            ) : null}
            {company.website ? (
              <a
                className="text-link no-underline hover:underline"
                href={websiteHref(company.website)}
                target="_blank"
                rel="noreferrer"
              >
                {company.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <div className="sm:text-right">
          <div className="flex items-baseline gap-2 sm:justify-end">
            <span className="num text-3xl font-semibold tracking-tight sm:text-4xl">
              {formatPrice(company.price, company.currency)}
            </span>
            <span className="text-xs text-muted">{currencyName(company.currency)}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-sm sm:justify-end">
            <span className={`num ${TREND_TEXT[trend]}`}>
              {company.change == null ? '—' : `${company.change > 0 ? '+' : ''}${company.change.toFixed(2)}`}
            </span>
            <Change value={company.changePercent} />
            {/* 涨跌和行情时间放一行，右侧高度和左侧名称块对齐 */}
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className={`size-1.5 rounded-full ${live ? 'bg-success' : 'bg-muted'}`} aria-hidden />
              {status}
              {company.quoteTime ? ` · ${company.quoteTime}` : ''}
            </span>
          </div>
        </div>
        {company.kind === 'US' ? (
          <Link
            to={optionsPath.chain(company.code)}
            className="inline-flex items-center gap-1.5 self-center rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground no-underline transition-colors hover:border-accent hover:text-accent"
          >
            <span className="num text-xs text-accent">Δ</span>
            {t('company.symbolHeader.options')}
            <span className="text-muted">→</span>
          </Link>
        ) : null}
      </div>
    </header>
  )
}
