import { Button, Kbd } from '@heroui/react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { SearchBox } from '../SearchBox'

const NAV = [
  { to: '/', label: '首页', end: true },
  { to: '/options', label: '期权', end: false },
  { to: '/method', label: '评分规则', end: false },
]

export function Header() {
  const home = useLocation().pathname === '/'
  const [theme, toggleTheme] = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-separator bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-4 sm:gap-6">
        <Link to="/" className="brand-logo shrink-0 text-[18px] font-bold tracking-wide no-underline">
          稳票
        </Link>

        <nav className="flex items-center gap-1" aria-label="栏目">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'rounded-md px-2.5 py-1.5 text-sm no-underline transition-colors',
                  isActive ? 'bg-default text-foreground' : 'text-muted hover:text-foreground',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {home ? null : (
            <div className="hidden md:block">
              <SearchBox size="compact" shortcut />
            </div>
          )}
          {home ? null : (
            <Kbd className="hidden lg:inline-flex" aria-hidden>
              /
            </Kbd>
          )}
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={theme === 'dark' ? '切换到浅色' : '切换到深色'}
            onPress={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </div>
      {home ? null : (
        <div className="container-page pb-2 md:hidden">
          <SearchBox size="compact" />
        </div>
      )}
    </header>
  )
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}
