import { useScrollSpy } from '../../hooks/misc'
import { t } from '../../lib/i18n'

export type NavItem = { id: string; label: string }

/** 吸顶的段落导航，对应 TradingView 标的页的“概览 / 财务 / …”标签条。 */
export function SectionNav({ items }: { items: NavItem[] }) {
  const active = useScrollSpy(items.map((item) => item.id))
  return (
    <nav
      aria-label={t('company.sectionNav.page')}
      className="sticky top-[calc(var(--header-h)-1px)] z-30 mt-5 mb-5 border-b border-separator bg-background/85 backdrop-blur-md"
    >
      <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 [scrollbar-width:none]">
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
                <span
                  className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full ${on ? 'bg-accent' : 'bg-transparent'}`}
                  aria-hidden
                />
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
