import { Dropdown, Header as MenuHeader, Kbd, type Selection } from '@heroui/react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { applyTheme, type Theme, useTheme } from '../../hooks/useTheme'
import { type Lang, setLang, t, useLang } from '../../lib/i18n'
import { MARKETS, type MarketId, setMarket, useMarket } from '../../lib/market'
import { SearchBox } from '../SearchBox'

/**
 * 一级导航只有两栏：公司（读懂一家公司：研究、排行、评分规则）和策略（期权数据、期权学堂，以后的短线指标）。
 * 策略栏下面再用一行二级导航分页。
 */
const isStrategy = (path: string) => path.startsWith('/options') || path.startsWith('/learn')

const NAV = [
  { to: '/', label: () => t('layout.header.companies'), match: (path: string) => !isStrategy(path) },
  { to: '/options', label: () => t('layout.header.strategies'), match: isStrategy },
]

const STRATEGY_TABS = [
  { to: '/options', label: () => t('layout.header.optionChain'), match: (path: string) => path.startsWith('/options') },
  { to: '/learn', label: () => t('layout.header.options101'), match: (path: string) => path.startsWith('/learn') },
]

export function Header() {
  const { pathname } = useLocation()
  const home = pathname === '/'

  return (
    <header className="sticky top-0 z-40 border-b border-separator bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-4 sm:gap-6">
        <Link to="/" className="brand-logo shrink-0 text-[18px] font-bold tracking-wide no-underline">
          稳票
        </Link>

        <nav className="flex items-center gap-1" aria-label={t('layout.header.sections')}>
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
                {item.label()}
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
          <SettingsMenu />
        </div>
      </div>
      {isStrategy(pathname) ? (
        <nav className="container-page flex gap-1 pb-2" aria-label={t('layout.header.strategies')}>
          {STRATEGY_TABS.map((tab) => {
            const on = tab.match(pathname)
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={on ? 'page' : undefined}
                className={[
                  'border-b-2 px-2 py-1 text-xs no-underline transition-colors',
                  on ? 'border-accent text-foreground' : 'border-transparent text-muted hover:text-foreground',
                ].join(' ')}
              >
                {tab.label()}
              </Link>
            )
          })}
        </nav>
      ) : null}
      {home ? null : (
        <div className="container-page pb-2 md:hidden">
          <SearchBox size="compact" />
        </div>
      )}
    </header>
  )
}

/** 语言名用各自的文字写，两种界面下都一样，不进文案文件 */
const LANGS: { id: Lang; label: string }[] = [
  { id: 'zh', label: '中文' },
  { id: 'en', label: 'English' },
]

/** 单选 Section 的选中值：只取第一个 key */
const picked = (keys: Selection) => (keys === 'all' ? undefined : (keys.values().next().value as string | undefined))

/**
 * 最右侧的设置下拉：市场、语言、主题。
 * 市场决定首页、排行榜、行业页看哪个市场；公司页和搜索不受限制。触发按钮上显示当前市场。
 */
function SettingsMenu() {
  const market = useMarket()
  const lang = useLang()
  const [theme] = useTheme()
  const current = MARKETS.find((item) => item.id === market) ?? MARKETS[0]
  const themes: { id: Theme; label: string; icon: ReactNode }[] = [
    { id: 'light', label: t('layout.header.themeLight'), icon: <SunIcon /> },
    { id: 'dark', label: t('layout.header.themeDark'), icon: <MoonIcon /> },
  ]

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={t('layout.header.settings')}
        className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 py-1 text-xs text-muted hover:text-foreground"
      >
        <span className="whitespace-nowrap text-foreground">{current.label()}</span>
        <span className="text-muted">·</span>
        <span className="whitespace-nowrap">{lang === 'en' ? 'EN' : '中'}</span>
        {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
        <ChevronIcon />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end" className="min-w-52">
        <Dropdown.Menu aria-label={t('layout.header.settings')}>
          <Dropdown.Section
            selectionMode="single"
            selectedKeys={[market]}
            disallowEmptySelection
            onSelectionChange={(keys) => {
              const next = picked(keys)
              if (next) setMarket(next as MarketId)
            }}
          >
            <MenuHeader>{t('layout.header.market')}</MenuHeader>
            {MARKETS.map((item) => (
              <Dropdown.Item key={item.id} id={item.id} textValue={item.label()}>
                <Dropdown.ItemIndicator />
                <span className="flex flex-col">
                  <span>{item.label()}</span>
                  <span className="text-[11px] text-muted">{item.hint()}</span>
                </span>
              </Dropdown.Item>
            ))}
          </Dropdown.Section>
          <Dropdown.Section
            selectionMode="single"
            selectedKeys={[lang]}
            disallowEmptySelection
            onSelectionChange={(keys) => {
              const next = picked(keys)
              if (next) setLang(next as Lang)
            }}
          >
            <MenuHeader>{t('layout.header.language')}</MenuHeader>
            {LANGS.map((item) => (
              <Dropdown.Item key={item.id} id={item.id} textValue={item.label} lang={item.id === 'zh' ? 'zh-CN' : 'en'}>
                <Dropdown.ItemIndicator />
                {item.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Section>
          <Dropdown.Section
            selectionMode="single"
            selectedKeys={[theme]}
            disallowEmptySelection
            onSelectionChange={(keys) => {
              const next = picked(keys)
              if (next) applyTheme(next as Theme)
            }}
          >
            <MenuHeader>{t('layout.header.theme')}</MenuHeader>
            {themes.map((item) => (
              <Dropdown.Item key={item.id} id={item.id} textValue={item.label}>
                <Dropdown.ItemIndicator />
                <span className="flex items-center gap-2">
                  {item.icon}
                  {item.label}
                </span>
              </Dropdown.Item>
            ))}
          </Dropdown.Section>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

function ChevronIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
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
