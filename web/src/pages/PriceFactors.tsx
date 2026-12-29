import { Accordion, Button } from '@heroui/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDocumentTitle, useScrollSpy } from '../hooks/misc'
import { t } from '../lib/i18n'
import { CHANNEL_TEXT, type Channel, FACTOR_SECTIONS, HORIZON_TEXT, HORIZONS, STYLES } from '../lib/priceFactors'
import { pick } from '../lib/stocks'

const SECTION_IDS = [...FACTOR_SECTIONS.map((s) => `sec-${s.id}`), 'sec-styles']

const CHANNEL_TONE: Record<Channel, string> = {
  earnings: 'bg-success/12 text-success',
  valuation: 'bg-accent/12 text-accent',
  flow: 'bg-warning/15 text-warning',
}

/** 股价受什么影响：理论页。版式同期权学堂：左侧吸顶目录，右侧按栏目分组的手风琴 */
export default function PriceFactorsPage() {
  useDocumentTitle(t('factors.title'))
  const [open, setOpen] = useState<Set<string>>(new Set())
  const active = useScrollSpy(SECTION_IDS)
  const total = FACTOR_SECTIONS.reduce((n, s) => n + s.factors.length, 0)

  const toc = [
    ...FACTOR_SECTIONS.map((s) => ({ id: `sec-${s.id}`, title: pick(s.title), count: s.factors.length as number | null })),
    { id: 'sec-styles', title: t('factors.styles'), count: null },
  ]

  return (
    <div className="grid gap-10 py-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav aria-label={t('options.learn.contents')} className="sticky top-[calc(var(--header-h)+32px)]">
          <ul className="m-0 list-none space-y-0.5 border-l border-separator p-0">
            {toc.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={[
                    '-ml-px flex items-center justify-between border-l-2 py-1.5 pr-2 pl-3 text-sm no-underline transition-colors',
                    active === item.id ? 'border-accent text-foreground' : 'border-transparent text-muted hover:text-foreground',
                  ].join(' ')}
                >
                  {item.title}
                  {item.count != null ? <span className="num text-xs text-muted">{item.count}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <article className="min-w-0 max-w-3xl">
        <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">{t('factors.title')}</h1>
        <p className="mt-3 text-base text-muted">{t('factors.intro', { total })}</p>

        {/* 时间尺度：越短越看资金和情绪，越长越看盈利 */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {HORIZONS.map((h) => (
            <div key={h.id} className="panel p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{pick(HORIZON_TEXT[h.id])}</span>
                <span className="text-xs text-muted">{pick(h.span)}</span>
              </div>
              <p className="m-0 mt-1.5 text-sm text-muted">{pick(h.main)}</p>
            </div>
          ))}
        </div>

        {FACTOR_SECTIONS.map((section) => {
          const ids = section.factors.map((f) => f.id)
          const allOpen = ids.every((id) => open.has(id))
          return (
            <section key={section.id} id={`sec-${section.id}`} className="mt-10 scroll-mt-[calc(var(--header-h)+16px)]">
              <header className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="m-0 text-xl font-semibold">{pick(section.title)}</h2>
                  <p className="m-0 mt-1 text-sm text-muted">{pick(section.intro)}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    setOpen((prev) => {
                      const next = new Set(prev)
                      for (const id of ids) {
                        if (allOpen) next.delete(id)
                        else next.add(id)
                      }
                      return next
                    })
                  }
                >
                  {allOpen ? t('options.learn.collapseAll') : t('options.learn.expandAll')}
                </Button>
              </header>

              <Accordion
                variant="surface"
                allowsMultipleExpanded
                expandedKeys={new Set(ids.filter((id) => open.has(id)))}
                onExpandedChange={(keys) =>
                  setOpen((prev) => {
                    const next = new Set(prev)
                    for (const id of ids) {
                      if (keys.has(id)) next.add(id)
                      else next.delete(id)
                    }
                    return next
                  })
                }
              >
                {section.factors.map((factor) => (
                  <Accordion.Item key={factor.id} id={factor.id}>
                    <Accordion.Heading>
                      <Accordion.Trigger className="items-start py-3.5 text-left">
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[15px] font-semibold">{pick(factor.title)}</span>
                            {factor.channel.map((c) => (
                              <span key={c} className={`rounded px-1.5 py-px text-[11px] font-medium ${CHANNEL_TONE[c]}`}>
                                {pick(CHANNEL_TEXT[c])}
                              </span>
                            ))}
                            <span className="text-[11px] text-muted">{factor.horizon.map((h) => pick(HORIZON_TEXT[h])).join(' · ')}</span>
                          </span>
                          <span className="mt-1 block text-sm font-normal text-muted">{pick(factor.summary)}</span>
                        </span>
                        <Accordion.Indicator />
                      </Accordion.Trigger>
                    </Accordion.Heading>
                    <Accordion.Panel>
                      <Accordion.Body className="space-y-2 text-sm leading-relaxed">
                        {factor.detail.map((p, i) => (
                          <p key={i} className="m-0">
                            {pick(p)}
                          </p>
                        ))}
                        {factor.example ? (
                          <p className="m-0 rounded-lg border-l-2 border-accent/60 bg-accent/5 px-3 py-2 text-muted">{pick(factor.example)}</p>
                        ) : null}
                        {factor.see ? (
                          <Link to={factor.see.to} className="inline-block text-sm text-link no-underline hover:underline">
                            {pick(factor.see.label)} →
                          </Link>
                        ) : null}
                      </Accordion.Body>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            </section>
          )
        })}

        <section id="sec-styles" className="mt-10 scroll-mt-[calc(var(--header-h)+16px)]">
          <h2 className="m-0 text-xl font-semibold">{t('factors.styles')}</h2>
          <p className="m-0 mt-1 mb-3 text-sm text-muted">{t('factors.stylesIntro')}</p>
          <div className="panel overflow-hidden">
            {STYLES.map((s, i) => (
              <div
                key={i}
                className={`grid gap-1 px-4 py-3 text-sm sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.3fr)] sm:gap-4 ${i ? 'border-t border-separator' : ''}`}
              >
                <span className="font-semibold">{pick(s.kind)}</span>
                <span className="text-muted">{pick(s.examples)}</span>
                <span>{pick(s.key)}</span>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-12 border-t border-separator pt-4 text-sm text-muted">{t('factors.disclaimer')}</p>
      </article>
    </div>
  )
}
