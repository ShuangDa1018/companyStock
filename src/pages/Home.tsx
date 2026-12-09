import { Card } from '@heroui/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { QuoteLite } from '../../shared/types'
import { SearchBox } from '../components/SearchBox'
import { Change } from '../components/ui/Change'
import { useDocumentTitle } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import { MARKETS, useMarket } from '../lib/market'
import { FEATURED, optionsPath, type Featured } from '../lib/markets'
import { readRecent } from '../lib/recent'
import { FACTORS } from '../lib/score'
import { isEn, t } from '../lib/i18n'

export function Home() {
  useDocumentTitle(null)
  const [recent] = useState(readRecent)
  const market = useMarket()
  const featured = FEATURED[market]
  const label = MARKETS.find((item) => item.id === market)?.label() ?? ''
  const { data } = useApi<{ quotes: QuoteLite[] }>(api.quotes(featured.map((item) => item.secid)))
  const quoteOf = (secid: string) => data?.quotes.find((entry) => entry.secid === secid)

  return (
    <div className="space-y-14">
      {/* 不在 section 上裁切：搜索下拉框要能伸出首屏，盖住下面的行情条 */}
      <section className="relative z-20 -mt-6 border-b border-separator pt-16 pb-14 sm:pt-24 sm:pb-20">
        {/* 背景光晕：单独一层裁切，避免横向溢出 */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-accent/15 blur-3xl" />
        </div>
        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="m-0 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
            {label} &nbsp;/&nbsp; {t('home.scoredSixPublicMetrics')}
          </p>
          <h1 className="m-0 mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">
            {t('home.understandFirst')}
            <span className="text-accent">{t('home.thenAct')}</span>
          </h1>
          <p className="m-0 mt-4 max-w-xl text-base text-muted sm:text-lg">
            {t('home.searchCompanyOrTicker')}
          </p>
          <div className="mt-8 flex w-full justify-center">
            <SearchBox shortcut />
          </div>
        </div>
      </section>

      <TickerTape featured={featured} quoteOf={quoteOf} />

      {recent.length ? (
        <section>
          <SectionTitle title={t('home.recentlyViewed')} />
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <Link
                key={item.secid}
                to={`/c/${item.secid}`}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm no-underline transition-colors hover:border-accent/60"
              >
                <span className="font-medium">{item.name}</span>
                <span className="num text-xs text-muted">{item.code}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionTitle
          title={t('home.startWithTheseCompanies', { label })}
          hint={t('home.liveQuotesMayDelayed')}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((item) => {
            const quote = quoteOf(item.secid)
            return (
              <Link key={item.secid} to={`/c/${item.secid}`} className="group no-underline">
                <Card className="h-full transition-colors group-hover:bg-surface-secondary">
                  <Card.Content className="flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-default text-sm font-semibold">
                        {item.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-semibold">
                          {isEn() ? item.name : quote?.name || item.name}
                        </p>
                        <p className="m-0 text-xs text-muted">{item.hint}</p>
                      </div>
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <span className="num text-lg font-medium">
                        {quote ? formatPrice(quote.price, quote.currency) : <span className="text-muted">—</span>}
                      </span>
                      {quote ? <Change value={quote.changePercent} badge /> : null}
                    </div>
                  </Card.Content>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>

      <section>
        <SectionTitle
          title={t('home.sixThingsScoreLooks')}
          action={
            <Link to="/method" className="text-sm text-link no-underline hover:underline">
              {t('home.fullRules')}
            </Link>
          }
        />
        <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {FACTORS.map((factor, index) => (
            <li key={factor.id} className="panel p-4">
              <div className="flex items-baseline justify-between">
                <span className="num text-xs text-accent">0{index + 1}</span>
                <span className="num text-xs text-muted">
                  {t('home.weight')} {Math.round(factor.weight * 100)}%
                </span>
              </div>
              <p className="m-0 mt-2 text-base font-semibold">{factor.name}</p>
              <p className="m-0 mt-1 text-sm text-muted">{factor.question}</p>
            </li>
          ))}
        </ol>
      </section>

      {market === 'us' ? (
        <section className="panel flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="m-0 text-lg font-semibold">{t('home.usOptions')}</p>
            <p className="m-0 mt-1 text-sm text-muted">
              {t('home.lookUpOptionChain')}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              to={optionsPath.home}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground no-underline hover:opacity-90"
            >
              {t('home.openOptionChain')}
            </Link>
            <Link
              to={optionsPath.learn()}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground no-underline hover:border-accent"
            >
              {t('home.options101')}
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  )
}

function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="flex items-baseline gap-3">
        <h2 className="m-0 text-xl font-semibold tracking-tight">{title}</h2>
        {hint ? <span className="text-xs text-muted">{hint}</span> : null}
      </div>
      {action}
    </div>
  )
}

/** TradingView 首页式滚动行情条；悬停暂停，减少动态效果时静止。 */
function TickerTape({
  featured,
  quoteOf,
}: {
  featured: Featured[]
  quoteOf: (secid: string) => QuoteLite | undefined
}) {
  const items = [...featured, ...featured]
  return (
    <section aria-label={t('home.tickerTape')} className="-mt-14 overflow-hidden border-b border-separator">
      <div className="flex w-max animate-ticker hover:[animation-play-state:paused]">
        {items.map((item, index) => {
          const quote = quoteOf(item.secid)
          return (
            <Link
              key={`${item.secid}-${index}`}
              to={`/c/${item.secid}`}
              aria-hidden={index >= featured.length || undefined}
              tabIndex={index >= featured.length ? -1 : undefined}
              className="flex shrink-0 items-center gap-2 border-r border-separator px-5 py-3 text-sm no-underline hover:bg-surface"
            >
              <span className="font-medium">{isEn() ? item.name : quote?.name || item.name}</span>
              <span className="num text-muted">{quote ? formatPrice(quote.price, quote.currency) : '—'}</span>
              {quote ? <Change value={quote.changePercent} className="text-xs" /> : null}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
