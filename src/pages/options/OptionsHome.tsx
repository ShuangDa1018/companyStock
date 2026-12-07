import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { QuoteLite } from '../../../shared/types'
import { SearchBox } from '../../components/SearchBox'
import { Change } from '../../components/ui/Change'
import { useDocumentTitle } from '../../hooks/misc'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { OPTION_POPULAR, optionsPath, usSymbolOf } from '../../lib/markets'
import { readRecent } from '../../lib/recent'

/** 从概念到数据：每张卡片一边讲概念，一边指到期权链里对应的那一列 */
const PATHS = [
  { concept: 'call-put', title: '认购与认沽', en: 'Call / Put', text: '期权链左边是认购，右边是认沽。先分清方向。' },
  { concept: 'moneyness', title: '实值与虚值', en: 'ITM / OTM', text: '表里带底色的是实值合约，蓝线是现价。' },
  { concept: 'implied-vol', title: '隐含波动率', en: 'IV · σ', text: '市场给未来波动的定价，决定期权贵不贵。', view: 'greeks' as const },
  { concept: 'delta', title: 'Delta', en: 'Δ', text: '标的涨 1 美元，期权大约涨多少。', view: 'greeks' as const },
]

/** 期权首页：查期权链（主任务）+ 常用标的 + 概念入口。 */
export default function OptionsHome() {
  const [params] = useSearchParams()
  useDocumentTitle('期权')
  const { data } = useApi<{ quotes: QuoteLite[] }>(api.quotes(OPTION_POPULAR.map((item) => item.secid)))
  const recent = readRecent().filter((item) => usSymbolOf(item.secid))

  // 旧链接 /options?c=delta 指向概念手册
  const legacy = params.get('c')
  if (legacy) return <Navigate to={optionsPath.learn(legacy)} replace />

  return (
    <div className="py-8 sm:py-10">
      <section className="max-w-3xl">
        <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">美股期权链</h1>
        <p className="m-0 mt-3 text-base text-muted">
          搜一只美股或 ETF，看它所有到期日的认购、认沽报价和持仓，以及推算出的 IV 与希腊字母。数据延迟约 15 分钟。
        </p>
        <div className="mt-6">
          <SearchBox target="options" />
        </div>
        {recent.length ? (
          <p className="m-0 mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            最近读过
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
          常用标的 <span className="ml-1 text-xs font-normal text-muted">期权成交最活跃的一批</span>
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
                  <span className="mt-0.5 block truncate text-xs text-muted">{item.name}</span>
                  <span className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="num text-sm text-foreground">{quote?.price == null ? '—' : quote.price.toFixed(2)}</span>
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
            看懂期权链 <span className="ml-1 text-xs font-normal text-muted">先读概念，再看真实数据</span>
          </h2>
          <Link to={optionsPath.learn()} className="shrink-0 text-sm text-link no-underline hover:underline">
            全部概念 →
          </Link>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map((item) => (
            <li key={item.concept} className="panel flex flex-col p-4">
              <p className="m-0 text-base font-semibold">
                {item.title} <span className="ml-1 font-mono text-xs font-normal text-muted">{item.en}</span>
              </p>
              <p className="m-0 mt-1.5 flex-1 text-sm text-muted">{item.text}</p>
              <p className="m-0 mt-3 flex gap-3 text-sm">
                <Link to={optionsPath.learn(item.concept)} className="text-link no-underline hover:underline">
                  读概念
                </Link>
                <Link to={optionsPath.chain('AAPL', item.view)} className="text-link no-underline hover:underline">
                  在 AAPL 里看
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
