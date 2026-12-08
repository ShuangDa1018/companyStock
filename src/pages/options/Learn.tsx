import { Accordion, Button } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useDocumentTitle, useScrollSpy } from '../../hooks/misc'
import { optionsPath } from '../../lib/markets'
import { OPTION_SECTIONS } from '../../lib/options'

/** 这些概念在期权链上有对应的列，可以直接去看真实数据 */
const LIVE_VIEW: Record<string, 'quote' | 'greeks' | 'gex'> = {
  'call-put': 'quote',
  strike: 'quote',
  premium: 'quote',
  moneyness: 'quote',
  'implied-vol': 'greeks',
  delta: 'greeks',
  gamma: 'greeks',
  theta: 'greeks',
  vega: 'greeks',
  'gamma-exposure': 'gex',
}

/** 「相关」按钮的文字：有符号的带上符号，如「Δ Delta」 */
const TITLES = new Map(
  OPTION_SECTIONS.flatMap((section) =>
    section.concepts.map((item) => [item.id, item.symbol && item.symbol.length <= 2 ? `${item.symbol} ${item.title}` : item.title] as const),
  ),
)
const TOTAL = TITLES.size

/** 期权知识库：左侧吸顶目录（文档站式），右侧按栏目分组的手风琴。 */
export default function OptionsPage() {
  useDocumentTitle('期权学堂')
  const [params, setParams] = useSearchParams()
  const focus = params.get('c')
  const [open, setOpen] = useState<Set<string>>(() => new Set(focus ? [focus] : []))
  const sectionIds = useMemo(() => OPTION_SECTIONS.map((section) => `sec-${section.id}`), [])
  const activeSection = useScrollSpy(sectionIds)

  useEffect(() => {
    if (!focus) return
    setOpen((prev) => (prev.has(focus) ? prev : new Set(prev).add(focus)))
    // 等展开动画开始后再滚动
    const timer = window.setTimeout(
      () => document.getElementById(focus)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      60,
    )
    return () => window.clearTimeout(timer)
  }, [focus])

  const jump = (id: string) => {
    setOpen((prev) => new Set(prev).add(id))
    setParams({ c: id }, { replace: true })
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const setMany = (ids: string[], expand: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (expand) next.add(id)
        else next.delete(id)
      }
      return next
    })

  return (
    <div className="grid gap-10 py-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav aria-label="期权栏目目录" className="sticky top-[calc(var(--header-h)+32px)]">
          <p className="m-0 mb-3 text-xs font-medium tracking-wider text-muted">目录</p>
          <ul className="m-0 list-none space-y-0.5 border-l border-separator p-0">
            {OPTION_SECTIONS.map((section) => {
              const on = activeSection === `sec-${section.id}`
              return (
                <li key={section.id}>
                  <a
                    href={`#sec-${section.id}`}
                    className={[
                      '-ml-px flex items-center justify-between border-l-2 py-1.5 pr-2 pl-3 text-sm no-underline transition-colors',
                      on ? 'border-accent text-foreground' : 'border-transparent text-muted hover:text-foreground',
                    ].join(' ')}
                  >
                    {section.title}
                    <span className="num text-xs text-muted">{section.concepts.length}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <article className="min-w-0 max-w-3xl">
        <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">期权学堂</h1>
        <p className="mt-3 text-base text-muted">
          把合约、定价和希腊字母拆开讲清楚。先建立共同语言，再谈策略。当前 {OPTION_SECTIONS.length} 组 · {TOTAL}{' '}
          条概念，点条目展开，也可以从“相关”跳转。
        </p>


        {OPTION_SECTIONS.map((section) => {
          const ids = section.concepts.map((item) => item.id)
          const allOpen = ids.every((id) => open.has(id))
          return (
            <section key={section.id} id={`sec-${section.id}`} className="mt-10 scroll-mt-[calc(var(--header-h)+16px)]">
              <header className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="m-0 text-xl font-semibold">
                    {section.title}
                    {section.en ? <span className="ml-2 text-sm font-normal text-muted">{section.en}</span> : null}
                  </h2>
                  <p className="m-0 mt-1 text-sm text-muted">{section.intro}</p>
                </div>
                <Button size="sm" variant="ghost" onPress={() => setMany(ids, !allOpen)}>
                  {allOpen ? '全部收起' : '全部展开'}
                </Button>
              </header>

              <Accordion
                variant="surface"
                allowsMultipleExpanded
                expandedKeys={new Set(ids.filter((id) => open.has(id)))}
                onExpandedChange={(keys) => {
                  setOpen((prev) => {
                    const next = new Set(prev)
                    for (const id of ids) {
                      if (keys.has(id)) next.add(id)
                      else next.delete(id)
                    }
                    return next
                  })
                }}
              >
                {section.concepts.map((concept) => (
                  <Accordion.Item key={concept.id} id={concept.id}>
                    {/* Item 的 id 是 react-aria 的选择 key，不会落到 DOM 上；锚点单独放 */}
                    <span id={concept.id} className="block scroll-mt-[calc(var(--header-h)+16px)]" aria-hidden />
                    <Accordion.Heading>
                      <Accordion.Trigger className="items-start py-3.5 text-left">
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            {concept.symbol ? (
                              <span className="num inline-grid min-w-7 place-items-center rounded-md bg-accent/10 px-1.5 text-sm font-semibold text-accent">
                                {concept.symbol}
                              </span>
                            ) : null}
                            <span className="text-[15px] font-semibold">{concept.title}</span>
                            {concept.en ? <span className="text-xs font-normal text-muted">{concept.en}</span> : null}
                          </span>
                          <span className="mt-1 block text-sm font-normal text-muted">{concept.summary}</span>
                        </span>
                        <Accordion.Indicator />
                      </Accordion.Trigger>
                    </Accordion.Heading>
                    <Accordion.Panel>
                      <Accordion.Body className="space-y-2 text-sm leading-relaxed">
                        {concept.detail.map((paragraph) => (
                          <p key={paragraph} className="m-0">
                            {paragraph}
                          </p>
                        ))}
                        {LIVE_VIEW[concept.id] ? (
                          <Link
                            to={optionsPath.chain('AAPL', LIVE_VIEW[concept.id] === 'quote' ? undefined : (LIVE_VIEW[concept.id] as 'greeks' | 'gex'))}
                            className="inline-block text-sm text-link no-underline hover:underline"
                          >
                            在 AAPL 期权链里看真实数据 →
                          </Link>
                        ) : null}
                        {concept.related?.length ? (
                          <div className="flex flex-wrap items-center gap-1.5 border-t border-separator pt-3">
                            <span className="mr-1 text-xs text-muted">相关</span>
                            {concept.related.map((id) => (
                              <Button key={id} size="sm" variant="secondary" className="h-7" onPress={() => jump(id)}>
                                {TITLES.get(id) ?? id}
                              </Button>
                            ))}
                          </div>
                        ) : null}
                      </Accordion.Body>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            </section>
          )
        })}

        <p className="mt-12 border-t border-separator pt-4 text-sm text-muted">
          说明用于建立概念，不是交易建议。规则与保证金以交易所和券商为准。{' '}
          <Link to={optionsPath.home} className="text-link no-underline hover:underline">
            去查一只美股的期权链
          </Link>
        </p>
      </article>
    </div>
  )
}
