import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { QuoteLite } from '../../../shared/types'
import { SearchBox } from '../../components/SearchBox'
import { Change } from '../../components/ui/Change'
import { useDocumentTitle } from '../../hooks/misc'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { t } from '../../lib/i18n'
import { OPTION_POPULAR, optionsPath, usSymbolOf } from '../../lib/markets'
import { readRecent } from '../../lib/recent'

/** 从概念到数据：每张卡片一边讲概念，一边指到期权链里对应的那一列 */
function paths() {
  return [
    {
      concept: 'call-put',
      title: t('options.optionsHome.callsPuts'),
      en: 'Call / Put',
      text: t('options.optionsHome.callsLeftPutsRight'),
    },
    {
      concept: 'moneyness',
      title: t('options.optionsHome.outMoney'),
      en: 'ITM / OTM',
      text: t('options.optionsHome.shadedRowsMoneyBlue'),
    },
    {
      concept: 'implied-vol',
      title: t('options.optionsHome.impliedVolatility'),
      en: 'IV · σ',
      text: t('options.optionsHome.marketsPriceFutureVolatility'),
      view: 'greeks' as const,
    },
    {
      concept: 'delta',
      title: 'Delta',
      en: 'Δ',
      text: t('options.optionsHome.howMuchOptionMoves'),
      view: 'greeks' as const,
    },
  ]
}

/** 期权首页：查期权链（主任务）+ 常用标的 + 概念入口。 */
export default function OptionsHome() {
  const [params] = useSearchParams()
  useDocumentTitle(t('options.optionsHome.optionChain'))
  const { data } = useApi<{ quotes: QuoteLite[] }>(api.quotes(OPTION_POPULAR.map((item) => item.secid)))
  const recent = readRecent().filter((item) => usSymbolOf(item.secid))

  // 旧链接 /options?c=delta 指向期权学堂
  const legacy = params.get('c')
  if (legacy) return <Navigate to={optionsPath.learn(legacy)} replace />

  return (
    <div className="py-4 sm:py-6">
      <section className="max-w-3xl">
        <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('options.optionsHome.usOptionChains')}
        </h1>
        <p className="m-0 mt-3 text-base text-muted">
          {t('options.optionsHome.searchAnyUsStock')}
        </p>
        <div className="mt-6">
          <SearchBox target="options" />
        </div>
        {recent.length ? (
          <p className="m-0 mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            {t('options.optionsHome.recentlyViewed')}
            {recent.map((item) => (
              <Link
                key={item.secid}
                to={optionsPath.chain(usSymbolOf(item.secid) as string)}
                className="rounded-md bg-surface-secondary px-2 py-0.5 text-foreground no-underline hover:text-accent"
              >
                {item.name} <span className="num text-muted">{item.code}</span>
              </Link>
            ))}
          </p>
        ) : null}
      </section>

      <section className="mt-10">
        <h2 className="m-0 mb-4 text-lg font-semibold">
          {t('options.optionsHome.popularUnderlyings')}{' '}
          <span className="ml-1 text-xs font-normal text-muted">
            {t('options.optionsHome.amongMostActiveOptions')}
          </span>
        </h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
          {OPTION_POPULAR.map((item) => {
            const symbol = usSymbolOf(item.secid) as string
            const quote = data?.quotes.find((entry) => entry.secid === item.secid)
            return (
              <li key={item.secid}>
                <Link
                  to={optionsPath.chain(symbol)}
                  className="panel block p-4 no-underline transition-colors hover:border-accent"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="num text-base font-semibold text-foreground">{symbol}</span>
                    <span className="text-[11px] text-muted">{item.hint}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {item.name}
                  </span>
                  <span className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="num text-sm text-foreground">
                      {quote?.price == null ? '—' : quote.price.toFixed(2)}
                    </span>
                    <Change value={quote?.changePercent ?? null} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="m-0 text-lg font-semibold">
            {t('options.optionsHome.readingChain')}{' '}
            <span className="ml-1 text-xs font-normal text-muted">
              {t('options.optionsHome.learnConceptThenSee')}
            </span>
          </h2>
          <Link to={optionsPath.learn()} className="shrink-0 text-sm text-link no-underline hover:underline">
            {t('options.optionsHome.allConcepts')}
          </Link>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {paths().map((item) => (
            <li key={item.concept} className="panel flex flex-col p-4">
              <p className="m-0 text-base font-semibold">
                {item.title} <span className="ml-1 font-mono text-xs font-normal text-muted">{item.en}</span>
              </p>
              <p className="m-0 mt-1.5 flex-1 text-sm text-muted">{item.text}</p>
              <p className="m-0 mt-3 flex gap-3 text-sm">
                <Link to={optionsPath.learn(item.concept)} className="text-link no-underline hover:underline">
                  {t('options.optionsHome.learn')}
                </Link>
                <Link to={optionsPath.chain('AAPL', item.view)} className="text-link no-underline hover:underline">
                  {t('options.optionsHome.seeAapl')}
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
