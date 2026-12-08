import { Button, Kbd } from '@heroui/react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { SearchBox } from '../SearchBox'

/**
 * 一级导航按“要做的事”分：读公司 / 看期权数据 / 学期权。
 * 评分规则是评分的说明文档，从评分卡、首页和页脚进入。
 */
const NAV = [
  { to: '/', label: '公司研究', match: (path: string) => path === '/' || path.startsWith('/c/') || path === '/method' },
  { to: '/options', label: '期权链', match: (path: string) => path.startsWith('/options') },
  { to: '/learn', label: '期权学堂', match: (path: string) => path.startsWith('/learn') },
]

export function Header() {
  const { pathname } = useLocation()
  const home = pathname === '/'
  const [theme, toggleTheme] = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-separator bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-4 sm:gap-6">
        <Link to="/" className="brand-logo shrink-0 text-[18px] font-bold tracking-wide no-underline">
          稳票
        </Link>

        <nav className="flex items-center gap-1" aria-label="栏目">
          {NAV.map((item) => {
            const on = item.match(pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={on ? 'page' : undefined}
                className={[
                  'rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap no-underline transition-colors',
                  on ? 'bg-default text-foreground' : 'text-muted hover:text-foreground',
                ].join(' ')}
              >
                {item.label}
              </Link>
            )
          })}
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
