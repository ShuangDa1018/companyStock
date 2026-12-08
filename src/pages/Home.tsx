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
import { FEATURED, optionsPath } from '../lib/markets'
import { readRecent } from '../lib/recent'
import { FACTORS } from '../lib/score'

export function Home() {
  useDocumentTitle(null)
  const [recent] = useState(readRecent)
  const { data } = useApi<{ quotes: QuoteLite[] }>(api.quotes(FEATURED.map((item) => item.secid)))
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
            沪深 · 港股 · 美股 &nbsp;/&nbsp; 六项公开指标打分
          </p>
          <h1 className="m-0 mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">
            先读懂，<span className="text-accent">再出手。</span>
          </h1>
          <p className="m-0 mt-4 max-w-xl text-base text-muted sm:text-lg">
            搜索公司名或股票代码。稳票整理公开行情、财务报表和卖方一致预期，给出当前股价和一份写明依据的买入评分。
          </p>
          <div className="mt-8 flex w-full justify-center">
            <SearchBox shortcut />
          </div>
        </div>
      </section>

      <TickerTape quoteOf={quoteOf} />

      {recent.length ? (
        <section>
          <SectionTitle title="最近读过" />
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
        <SectionTitle title="从这些公司开始" hint="实时报价，可能延迟" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED.map((item) => {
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
                        <p className="m-0 truncate text-sm font-semibold">{quote?.name || item.name}</p>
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
          title="评分只看六件事"
          action={
            <Link to="/method" className="text-sm text-link no-underline hover:underline">
              完整规则 →
            </Link>
          }
        />
        <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {FACTORS.map((factor, index) => (
            <li key={factor.id} className="panel p-4">
              <div className="flex items-baseline justify-between">
                <span className="num text-xs text-accent">0{index + 1}</span>
                <span className="num text-xs text-muted">权重 {Math.round(factor.weight * 100)}%</span>
              </div>
              <p className="m-0 mt-2 text-base font-semibold">{factor.name}</p>
              <p className="m-0 mt-1 text-sm text-muted">{factor.question}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="m-0 text-lg font-semibold">
            美股期权 <span className="ml-1 text-xs font-normal text-muted">Options</span>
          </p>
          <p className="m-0 mt-1 text-sm text-muted">查任意美股或 ETF 的期权链：报价、持仓、IV 与希腊字母；看不懂的列，期权学堂里都有。</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            to={optionsPath.home}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground no-underline hover:opacity-90"
          >
            查期权链
          </Link>
          <Link
            to={optionsPath.learn()}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground no-underline hover:border-accent"
          >
            期权学堂
          </Link>
        </div>
      </section>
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
function TickerTape({ quoteOf }: { quoteOf: (secid: string) => QuoteLite | undefined }) {
  const items = [...FEATURED, ...FEATURED]
  return (
    <section aria-label="行情条" className="-mt-14 overflow-hidden border-b border-separator">
      <div className="flex w-max animate-ticker hover:[animation-play-state:paused]">
        {items.map((item, index) => {
          const quote = quoteOf(item.secid)
          return (
            <Link
              key={`${item.secid}-${index}`}
              to={`/c/${item.secid}`}
              aria-hidden={index >= FEATURED.length || undefined}
              tabIndex={index >= FEATURED.length ? -1 : undefined}
              className="flex shrink-0 items-center gap-2 border-r border-separator px-5 py-3 text-sm no-underline hover:bg-surface"
            >
              <span className="font-medium">{quote?.name || item.name}</span>
              <span className="num text-muted">{quote ? formatPrice(quote.price, quote.currency) : '—'}</span>
              {quote ? <Change value={quote.changePercent} className="text-xs" /> : null}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
