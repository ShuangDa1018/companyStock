import { Dropdown, Header as MenuHeader, type Selection } from '@heroui/react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { displayName, logout, useAuth } from '../../lib/auth'
import { switchTheme, type Theme, useTheme } from '../../hooks/useTheme'
import { type Lang, setLang, t, useLang } from '../../lib/i18n'
import { MARKETS, type MarketId, setMarket, useMarket } from '../../lib/market'
import { SearchBox } from '../SearchBox'

/**
 * 一级导航只有两栏：公司（精选与行业、排行榜、行业分析、行业板块、股价因素、评分规则）和策略（期权链、期权学堂，以后的短线指标）。
 * 点栏目名进入该栏主页；鼠标悬停或键盘聚焦时展开下拉，列出栏目下的各页。
 */
const isStrategy = (path: string) => path.startsWith('/options') || path.startsWith('/learn')
/** 首页 / 不属于任何一栏 */
const isCompany = (path: string) => path !== '/' && !isStrategy(path)

type NavItem = { to: string; label: () => string; match: (path: string) => boolean }

const NAV: (NavItem & { children: NavItem[] })[] = [
  {
    to: '/companies',
    label: () => t('layout.header.companies'),
    match: isCompany,
    children: [
      { to: '/companies', label: () => t('layout.header.overview'), match: (path) => path.startsWith('/companies') },
      { to: '/rank', label: () => t('layout.header.ranking'), match: (path) => path.startsWith('/rank') },
      { to: '/industry', label: () => t('layout.header.industry'), match: (path) => path.startsWith('/industry') },
      { to: '/sectors', label: () => t('layout.header.sectors'), match: (path) => path.startsWith('/sectors') },
      { to: '/factors', label: () => t('layout.header.factors'), match: (path) => path.startsWith('/factors') },
      { to: '/method', label: () => t('layout.appShell.scoringRules'), match: (path) => path.startsWith('/method') },
    ],
  },
  {
    to: '/options',
    label: () => t('layout.header.strategies'),
    match: isStrategy,
    children: [
      { to: '/options', label: () => t('layout.header.optionChain'), match: (path) => path.startsWith('/options') },
      { to: '/learn', label: () => t('layout.header.options101'), match: (path) => path.startsWith('/learn') },
    ],
  },
]

export function Header() {
  const { pathname } = useLocation()
  const home = pathname === '/'

  return (
    <header className="sticky top-0 z-40 border-b border-separator bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-4 sm:gap-6">
        <Link to="/" className="flex shrink-0 items-center gap-2 no-underline">
          <img src="/favicon.svg" alt="" width={26} height={26} className="rounded-[7px]" />
          <span className="brand-logo text-[18px] font-bold tracking-wide">{t('brand.name')}</span>
        </Link>

        <nav className="flex items-center gap-1" aria-label={t('layout.header.sections')}>
          {NAV.map((item) => (
            <NavMenu key={item.to} item={item} pathname={pathname} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {home ? null : (
            <div className="hidden md:block">
              <SearchBox size="compact" shortcut />
            </div>
          )}
          <SettingsMenu />
          <AccountMenu />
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

/**
 * 一级栏目：点名字进入栏目主页；悬停或 Tab 聚焦时展开下拉。
 * 用 CSS 的 group-hover / focus-within 控制显示，菜单和按钮之间用 pt 留出可悬停的桥，鼠标移下去不会断开。
 */
function NavMenu({ item, pathname }: { item: NavItem & { children: NavItem[] }; pathname: string }) {
  const on = item.match(pathname)
  return (
    <div className="group relative">
      <Link
        to={item.to}
        aria-current={on ? 'page' : undefined}
        aria-haspopup="menu"
        className={[
          'flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap no-underline transition-colors',
          on ? 'bg-default text-foreground' : 'text-muted hover:text-foreground',
        ].join(' ')}
      >
        {item.label()}
        <span className="transition-transform group-hover:rotate-180 group-focus-within:rotate-180">
          <ChevronIcon />
        </span>
      </Link>
      <div className="invisible absolute top-full left-0 z-50 pt-1.5 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <ul role="menu" className="m-0 min-w-36 list-none rounded-lg border border-border bg-[var(--overlay)] p-1 shadow-lg">
          {item.children.map((child) => {
            const current = child.match(pathname)
            return (
              <li key={child.to} role="none">
                <Link
                  role="menuitem"
                  to={child.to}
                  aria-current={current ? 'page' : undefined}
                  onClick={(event) => event.currentTarget.blur()}
                  className={[
                    'block rounded-md px-3 py-1.5 text-sm whitespace-nowrap no-underline transition-colors hover:bg-default',
                    current ? 'text-accent' : 'text-foreground',
                  ].join(' ')}
                >
                  {child.label()}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** 账号入口：未登录显示“登录”，登录后是带名字首字母的头像，下拉里有邮箱和退出 */
function AccountMenu() {
  const { loading, user } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  if (loading) return <span className="size-8 shrink-0" aria-hidden />
  if (!user) {
    if (pathname === '/login') return null
    return (
      <Link
        to={`/login?next=${encodeURIComponent(pathname + search)}`}
        className="btn-glow shrink-0 rounded-lg px-3.5 py-1 text-xs whitespace-nowrap"
      >
        {t('auth.login')}
      </Link>
    )
  }
  const name = displayName(user)
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={t('auth.account')}
        className={`grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-accent text-sm font-semibold text-accent-foreground uppercase ${user.member ? 'avatar-member' : ''}`}
      >
        {name.slice(0, 1)}
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end" className="min-w-52">
        <Dropdown.Menu
          aria-label={t('auth.account')}
          onAction={async (key) => {
            if (key === 'account') navigate('/account')
            if (key === 'logout') {
              await logout()
              navigate('/')
            }
          }}
        >
          <Dropdown.Section>
            <MenuHeader>
              <span className="block truncate text-sm text-foreground">{name}</span>
              <span className="block truncate text-xs font-normal text-muted">{user.email}</span>
            </MenuHeader>
            <Dropdown.Item id="account" textValue={t('account.title')}>
              {t('account.title')}
            </Dropdown.Item>
            <Dropdown.Item id="logout" textValue={t('auth.logout')}>
              {t('auth.logout')}
            </Dropdown.Item>
          </Dropdown.Section>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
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
              if (next) switchTheme(next as Theme)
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
