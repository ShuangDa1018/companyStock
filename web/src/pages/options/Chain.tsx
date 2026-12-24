import { Button, Card, Chip, Skeleton, Tabs } from '@heroui/react'
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import type { OptionChain, OptionExpiry, OptionQuote, OptionRow, SearchHit } from '../../../shared/types'
import { SearchBox } from '../../components/SearchBox'
import { useDocumentTitle } from '../../hooks/misc'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { currencyName } from '../../lib/format'
import { isEn, locale, t } from '../../lib/i18n'
import { optionsPath, usMarketOpen } from '../../lib/markets'
import { GammaWall } from './GammaWall'
import { NEW_TAB } from '../../lib/openCompany'

type View = 'quote' | 'greeks' | 'gex'

type Column = {
  key: string
  /** 列名（读的时候按当前语言取） */
  label: () => string
  /** 中文模式下注在列名下的英文缩写 */
  term?: string
  /** 希腊字母符号，两种语言都显示 */
  symbol?: string
  /** 指向期权知识库的条目 */
  concept?: string
  get: (q: OptionQuote) => string
}

const fixed = (digits: number) => (value: number | null) => (value == null ? '—' : value.toFixed(digits))
const signed = (value: number | null) => (value == null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(2)}`)
const count = (value: number | null) => (value == null ? '—' : value.toLocaleString('en-US'))
const pct = (value: number | null) => (value == null ? '—' : `${(value * 100).toFixed(1)}%`)

const COLUMNS: Record<'quote' | 'greeks', Column[]> = {
  quote: [
    { key: 'last', label: () => t('options.chain.col.last'), term: 'Last', concept: 'premium', get: (q) => fixed(2)(q.last) },
    { key: 'change', label: () => t('options.chain.col.change'), term: 'Chg', get: (q) => signed(q.change) },
    { key: 'bid', label: () => t('options.chain.col.bid'), term: 'Bid', get: (q) => fixed(2)(q.bid) },
    { key: 'ask', label: () => t('options.chain.col.ask'), term: 'Ask', get: (q) => fixed(2)(q.ask) },
    { key: 'volume', label: () => t('options.chain.col.volume'), term: 'Vol', get: (q) => count(q.volume) },
    { key: 'oi', label: () => t('options.chain.col.openInterest'), term: 'OI', get: (q) => count(q.openInterest) },
  ],
  greeks: [
    { key: 'iv', label: () => 'IV', symbol: 'σ', concept: 'implied-vol', get: (q) => pct(q.iv) },
    { key: 'delta', label: () => 'Delta', symbol: 'Δ', concept: 'delta', get: (q) => fixed(3)(q.delta) },
    { key: 'gamma', label: () => 'Gamma', symbol: 'Γ', concept: 'gamma', get: (q) => fixed(4)(q.gamma) },
    { key: 'theta', label: () => 'Theta', symbol: 'Θ', concept: 'theta', get: (q) => fixed(3)(q.theta) },
    { key: 'vega', label: () => 'Vega', symbol: 'ν', concept: 'vega', get: (q) => fixed(3)(q.vega) },
  ],
}

const MONTH_ZH: Record<string, number> = {
  January: 1,
  February: 2,
  March: 3,
  April: 4,
  May: 5,
  June: 6,
  July: 7,
  August: 8,
  September: 9,
  October: 10,
  November: 11,
  December: 12,
}

/** "December 2026" → "26年12月"；英文模式 → "Dec 2026" */
function monthLabel(label: string): string {
  const [name, year] = label.split(' ')
  if (isEn()) return name && year ? `${name.slice(0, 3)} ${year}` : label
  return MONTH_ZH[name] && year ? `${year.slice(2)}年${MONTH_ZH[name]}月` : label
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-18" → "12月18日"；英文模式 → "Dec 18" */
function dayLabel(date: string): string {
  const [, m, d] = date.split('-')
  if (isEn()) return `${MONTH_SHORT[Number(m) - 1] ?? m} ${Number(d)}`
  return `${Number(m)}月${Number(d)}日`
}

/** 美股期权链：T 型报价表，左认购、右认沽，中间行权价。 */
export default function OptionChainPage() {
  const { symbol: raw = '' } = useParams()
  const symbol = raw.toUpperCase()
  const [params, setParams] = useSearchParams()
  const month = params.get('m')
  const marketOpen = useMarketOpen()
  const { data, error, loading, refreshing, updatedAt, reload } = useApi<OptionChain>(api.options(symbol, month), {
    refreshMs: marketOpen ? REFRESH_MS : null,
  })
  useDocumentTitle(`${symbol} ${t('options.chain.optionChain')}`)

  const pick = (key: 'm' | 'e', value: string) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    if (key === 'm') next.delete('e')
    setParams(next, { replace: true })
  }

  // 搜索接口里能找到这只股票时，给出回到公司页的链接和中文名（英文模式下不显示中文名）
  const lookup = useApi<{ hits: SearchHit[] }>(api.search(symbol))
  const company = lookup.data?.hits.find((hit) => hit.kind === 'US' && hit.code === symbol)

  const expiry = data?.expiries.find((item) => item.date === params.get('e')) ?? data?.expiries[0]

  return (
    <div className="py-4 sm:py-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="num m-0 text-3xl font-semibold tracking-tight sm:text-4xl">{symbol}</h1>
            <span className="text-sm text-muted">
              {isEn() || !company?.name ? t('options.chain.optionChainSubtitle') : company.name}
            </span>
            {company ? (
              <Link to={`/c/${company.secid}`} {...NEW_TAB} className="text-sm text-link no-underline hover:underline">
                {t('options.chain.companyResearch')}
              </Link>
            ) : null}
          </div>
          {data ? (
            <p className="m-0 mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted">
              <span>
                {t('options.chain.underlying')}{' '}
                <span className="num text-lg font-semibold text-foreground">
                  {isEn() ? `$${fixed(2)(data.underlying)}` : fixed(2)(data.underlying)}
                </span>
                {isEn() ? null : ` ${currencyName('USD')}`}
              </span>
              {data.asOf ? <span>{t('options.chain.asEt', { asOf: data.asOf })}</span> : null}
            </p>
          ) : null}
          {data ? (
            <LiveStatus open={marketOpen} refreshing={refreshing} updatedAt={updatedAt} onReload={reload} />
          ) : null}
        </div>
        <div className="flex w-full lg:w-auto lg:justify-end">
          <SearchBox target="options" size="compact" />
        </div>
      </div>

      {loading && !data ? <ChainSkeleton /> : null}
      {error && !data ? (
        <Card className="mt-8">
          <Card.Content className="py-10 text-center">
            <p className="m-0 text-base font-medium">{error}</p>
            <p className="m-0 mt-2 text-sm text-muted">
              {t('options.chain.makeSureSymbolUs')}
            </p>
          </Card.Content>
        </Card>
      ) : null}

      {data ? (
        <>
          <PillRow label={t('options.chain.expirationMonth')}>
            {data.months.map((item) => (
              <Pill key={item.value} active={item.value === data.month} onPress={() => pick('m', item.value)}>
                {monthLabel(item.label)}
              </Pill>
            ))}
          </PillRow>
          <PillRow label={t('options.chain.expiration')}>
            {data.expiries.map((item) => (
              <Pill key={item.date} active={item.date === expiry?.date} onPress={() => pick('e', item.date)}>
                {dayLabel(item.date)}
                <span className="num ml-1.5 text-[11px] opacity-60">
                  {item.days}
                  {t('options.chain.d')}
                </span>
              </Pill>
            ))}
          </PillRow>
          {expiry && data.underlying != null ? (
            <ChainView
              expiry={expiry}
              spot={data.underlying}
              chain={data}
              view={params.get('v') === 'greeks' || params.get('v') === 'gex' ? (params.get('v') as View) : 'quote'}
              onView={(view) => {
                const next = new URLSearchParams(params)
                if (view !== 'quote') next.set('v', view)
                else next.delete('v')
                setParams(next, { replace: true })
              }}
            />
          ) : null}
          <p className="mt-6 text-xs leading-relaxed text-muted">
            {t('options.chain.quotesVolumeOpenInterest', { value: (data.rate * 100).toFixed(0) })}
          </p>
        </>
      ) : null}
    </div>
  )
}

function PillRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <p className="m-0 mb-2 text-xs text-muted">{label}</p>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">{children}</div>
    </div>
  )
}

function Pill({ active, onPress, children }: { active: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={active}
      className={[
        'shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-sm whitespace-nowrap transition-colors',
        active
          ? 'border-accent bg-accent/10 font-medium text-accent'
          : 'border-border bg-transparent text-muted hover:border-muted hover:text-foreground',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

/** 这一到期日的摘要：平值 IV、预期波动、认沽/认购比 */
function Summary({ expiry, spot, atm }: { expiry: OptionExpiry; spot: number; atm: OptionRow | undefined }) {
  const atmIv = atm ? avg(atm.call.iv, atm.put.iv) : null
  const move = atmIv == null ? null : spot * atmIv * Math.sqrt(Math.max(expiry.days, 1) / 365)
  const total = (pick: (row: OptionRow) => number | null) => expiry.rows.reduce((sum, row) => sum + (pick(row) ?? 0), 0)
  const callOi = total((row) => row.call.openInterest)
  const putOi = total((row) => row.put.openInterest)
  const callVol = total((row) => row.call.volume)
  const putVol = total((row) => row.put.volume)

  // term 是英文术语，中文模式注在名称旁
  const items: { label: string; term: string; value: string; hint: string; concept?: string }[] = [
    {
      label: t('options.chain.atmIv'),
      term: 'ATM IV',
      value: pct(atmIv),
      hint: t('options.chain.impliedVolatilityAtStrike'),
      concept: 'implied-vol',
    },
    {
      label: t('options.chain.expectedMove'),
      term: 'Expected Move',
      value: move == null ? '—' : `±${move.toFixed(2)}`,
      hint:
        move == null
          ? ''
          : t('options.chain.68ChanceFinishingBetween', { value: (spot - move).toFixed(0), value2: (spot + move).toFixed(0) }),
    },
    {
      label: t('options.chain.putCallOi'),
      term: 'Put/Call OI',
      value: callOi ? (putOi / callOi).toFixed(2) : '—',
      hint: t('options.chain.callsPuts', { value: callOi.toLocaleString('en-US'), value2: putOi.toLocaleString('en-US') }),
    },
    {
      label: t('options.chain.putCallVolume'),
      term: 'Put/Call Vol',
      value: callVol ? (putVol / callVol).toFixed(2) : '—',
      hint: t('options.chain.contractsTradedToday', { value: (callVol + putVol).toLocaleString('en-US') }),
    },
  ]

  return (
    <dl className="m-0 mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.term} className="bg-surface px-4 py-3">
          <dt className="text-xs text-muted">
            {item.concept ? (
              <Link to={optionsPath.learn(item.concept)} className="text-muted no-underline hover:text-accent">
                {item.label}
              </Link>
            ) : (
              item.label
            )}
            {isEn() ? null : <span className="ml-1.5 font-mono text-[10px] opacity-70">{item.term}</span>}
          </dt>
          <dd className="num m-0 mt-1 text-xl font-semibold">{item.value}</dd>
          {item.hint ? <dd className="m-0 mt-0.5 text-[11px] text-muted">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

function avg(a: number | null, b: number | null): number | null {
  if (a != null && b != null) return (a + b) / 2
  return a ?? b
}

const NEAR = 10

function ChainView({
  chain,
  expiry,
  spot,
  view,
  onView,
}: {
  chain: OptionChain
  expiry: OptionExpiry
  spot: number
  view: View
  onView: (view: View) => void
}) {
  const [all, setAll] = useState(false)
  const columns = COLUMNS[view === 'gex' ? 'quote' : view]

  // 现价落在哪两档之间：前面的行认购是实值，后面的行认沽是实值
  const split = expiry.rows.findIndex((row) => row.strike > spot)
  const pivot = split === -1 ? expiry.rows.length : split
  const atm = useMemo(
    () =>
      expiry.rows.reduce<OptionRow | undefined>(
        (best, row) => (!best || Math.abs(row.strike - spot) < Math.abs(best.strike - spot) ? row : best),
        undefined,
      ),
    [expiry, spot],
  )
  const start = all ? 0 : Math.max(0, pivot - NEAR)
  const end = all ? expiry.rows.length : Math.min(expiry.rows.length, pivot + NEAR)
  const rows = expiry.rows.slice(start, end)
  const hidden = expiry.rows.length - rows.length

  const head = (column: Column) => {
    // 希腊字母列两种语言都显示名称 + 符号；报价列中文模式在下面注英文缩写
    const main = column.label()
    const sub = column.symbol ?? (isEn() ? null : column.term)
    return (
      <span className="inline-flex flex-col items-end leading-tight">
        {column.concept ? (
          <Link to={optionsPath.learn(column.concept)} className="text-muted no-underline hover:text-accent">
            {main}
          </Link>
        ) : (
          main
        )}
        {sub ? <span className="font-mono text-[10px] font-normal opacity-60">{sub}</span> : null}
      </span>
    )
  }

  return (
    <>
      <Summary expiry={expiry} spot={spot} atm={atm} />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs selectedKey={view} onSelectionChange={(key) => onView(key as View)}>
          <Tabs.ListContainer>
            <Tabs.List aria-label={t('options.chain.view')}>
              <Tabs.Tab id="quote" className="px-3 text-xs whitespace-nowrap">
                {t('options.chain.quotes')}
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="greeks" className="px-3 text-xs whitespace-nowrap">
                {t('options.chain.greeks')}
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="gex" className="px-3 text-xs whitespace-nowrap">
                {t('options.chain.gammaExposure')}
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
        <div className={`flex items-center gap-3 text-xs text-muted ${view === 'gex' ? 'hidden' : ''}`}>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-accent/30" aria-hidden />
            {t('options.chain.money')}
          </span>
          {hidden || all ? (
            <Button size="sm" variant="ghost" onPress={() => setAll(!all)}>
              {all
                ? t('options.chain.showStrikesNearPrice', { NEAR })
                : t('options.chain.showAllStrikes', { length: expiry.rows.length })}
            </Button>
          ) : null}
        </div>
      </div>

      {view === 'gex' ? <GammaWall chain={chain} expiry={expiry} spot={spot} /> : null}
      <div className={`panel mt-3 overflow-x-auto ${view === 'gex' ? 'hidden' : ''}`}>
        <table className="num w-full min-w-[760px] border-collapse text-right text-[13px]">
          <thead>
            <tr className="text-xs">
              <th colSpan={columns.length} className="border-b border-separator py-2 text-center font-semibold text-up">
                {t('options.chain.calls')}
              </th>
              <th className="border-x border-b border-separator bg-surface-secondary" />
              <th
                colSpan={columns.length}
                className="border-b border-separator py-2 text-center font-semibold text-down"
              >
                {t('options.chain.puts')}
              </th>
            </tr>
            <tr className="text-xs text-muted">
              {[...columns].reverse().map((column) => (
                <th key={`c-${column.key}`} className="border-b border-separator px-3 py-2 font-medium">
                  {head(column)}
                </th>
              ))}
              <th className="border-x border-b border-separator bg-surface-secondary px-3 py-2 text-center font-medium">
                <span className="inline-flex flex-col items-center leading-tight">
                  <Link to={optionsPath.learn('strike')} className="text-muted no-underline hover:text-accent">
                    {t('options.chain.strike')}
                  </Link>
                  <span className="font-mono text-[10px] font-normal opacity-60">{t('options.chain.k')}</span>
                </span>
              </th>
              {columns.map((column) => (
                <th key={`p-${column.key}`} className="border-b border-separator px-3 py-2 font-medium">
                  {head(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const at = start + index
              const callItm = at < pivot
              const putItm = at >= pivot
              return (
                <Fragment key={row.strike}>
                  {at === pivot ? <SpotLine spot={spot} span={columns.length * 2 + 1} /> : null}
                  <tr className="hover:bg-surface-secondary/60">
                    {[...columns].reverse().map((column) => (
                      <td
                        key={column.key}
                        className={`border-b border-separator px-3 py-1.5 ${callItm ? 'bg-accent/12' : ''}`}
                      >
                        {column.get(row.call)}
                      </td>
                    ))}
                    <td
                      className={`border-x border-b border-separator bg-surface-secondary px-3 py-1.5 text-center font-semibold ${row === atm ? 'text-accent' : ''}`}
                    >
                      {row.strike.toFixed(row.strike % 1 ? 1 : 0)}
                    </td>
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`border-b border-separator px-3 py-1.5 ${putItm ? 'bg-accent/12' : ''}`}
                      >
                        {column.get(row.put)}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              )
            })}
            {pivot >= start + rows.length && pivot === expiry.rows.length ? (
              <SpotLine spot={spot} span={columns.length * 2 + 1} />
            ) : null}
          </tbody>
        </table>
      </div>
      {view === 'greeks' ? (
        <p className="m-0 mt-2 text-xs text-muted">
          {t('options.chain.changePremiumPerDay')}
        </p>
      ) : null}
    </>
  )
}

function SpotLine({ spot, span }: { spot: number; span: number }) {
  return (
    <tr aria-label={`${t('options.chain.price')} ${spot.toFixed(2)}`}>
      <td colSpan={span} className="relative h-6 border-b border-separator p-0">
        <div className="absolute inset-x-0 top-1/2 h-px bg-accent" />
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
          {t('options.chain.price')} {spot.toFixed(2)}
        </span>
      </td>
    </tr>
  )
}

function ChainSkeleton() {
  return (
    <div className="mt-8 space-y-3" aria-busy>
      <Skeleton className="h-9 w-2/3 rounded-lg" />
      <Skeleton className="h-9 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-96 w-full rounded-xl" />
      <p className="m-0 text-center text-xs text-muted">
        <Chip size="sm" variant="soft">
          {t('options.chain.firstLoad')}
        </Chip>{' '}
        {t('options.chain.optionsFeedSlowFirst')}
      </p>
    </div>
  )
}

const REFRESH_MS = 60_000

/** 每分钟重新判断一次是否在美股交易时段 */
function useMarketOpen(): boolean {
  const [open, setOpen] = useState(() => usMarketOpen())
  useEffect(() => {
    const timer = window.setInterval(() => setOpen(usMarketOpen()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return open
}

/** 刷新状态条：盘中显示倒计时，休市说明为什么不动 */
function LiveStatus({
  open,
  refreshing,
  updatedAt,
  onReload,
}: {
  open: boolean
  refreshing: boolean
  updatedAt: number | null
  onReload: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const left =
    updatedAt == null
      ? null
      : Math.min(REFRESH_MS / 1000, Math.max(0, Math.ceil((updatedAt + REFRESH_MS - now) / 1000)))
  const time = updatedAt == null ? '—' : new Date(updatedAt).toLocaleTimeString(locale(), { hour12: false })

  return (
    <p className="m-0 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="relative flex size-2" aria-hidden>
          {open ? (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
          ) : null}
          <span className={`relative inline-flex size-2 rounded-full ${open ? 'bg-success' : 'bg-muted'}`} />
        </span>
        {open
          ? t('options.chain.marketOpenRefreshesEvery')
          : t('options.chain.marketClosedShowingLast')}
      </span>
      <span>
        {t('options.chain.updated')} <span className="num">{time}</span>
        {open && left != null && !refreshing ? (
          <span className="num">{t('options.chain.nextS', { left })}</span>
        ) : null}
      </span>
      <button
        type="button"
        onClick={onReload}
        disabled={refreshing}
        className="cursor-pointer rounded-md border border-border bg-transparent px-2 py-0.5 text-xs text-foreground hover:border-accent hover:text-accent disabled:cursor-default disabled:opacity-60"
      >
        {refreshing ? t('options.chain.refreshing') : t('options.chain.refreshNow')}
      </button>
      <span>{t('options.chain.sourceDataDelayedAbout')}</span>
    </p>
  )
}
