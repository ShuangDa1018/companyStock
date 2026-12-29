import { useLayoutEffect, useRef, useState } from 'react'
import { useScrollSpy } from '../../hooks/misc'
import { t } from '../../lib/i18n'

export type NavItem = { id: string; label: string }

/** 吸顶的段落导航，对应 TradingView 标的页的“概览 / 财务 / …”标签条。下划线随当前段落滑动 */
export function SectionNav({ items }: { items: NavItem[] }) {
  const active = useScrollSpy(items.map((item) => item.id))
  const list = useRef<HTMLUListElement>(null)
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>('[aria-current="location"]')
      // 下划线比文字两侧各缩进 12px，和原来的 inset-x-3 一致
      setBar(el ? { left: el.offsetLeft + 12, width: el.offsetWidth - 24 } : null)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [active, items])

  return (
    <nav
      aria-label={t('company.sectionNav.page')}
      className="sticky top-[calc(var(--header-h)-1px)] z-30 mt-5 mb-5 border-b border-separator bg-background/85 backdrop-blur-md"
    >
      <ul ref={list} className="relative m-0 flex list-none gap-1 overflow-x-auto p-0 [scrollbar-width:none]">
        {items.map((item) => {
          const on = item.id === active
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                aria-current={on ? 'location' : undefined}
                className={[
                  'relative block px-3 py-2.5 text-sm no-underline transition-colors',
                  on ? 'text-foreground' : 'text-muted hover:text-foreground',
                ].join(' ')}
              >
                {item.label}
              </a>
            </li>
          )
        })}
        {bar ? (
          <li
            aria-hidden
            className="pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-accent transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
            style={{ left: bar.left, width: bar.width }}
          />
        ) : null}
      </ul>
    </nav>
  )
}
