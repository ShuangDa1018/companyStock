import { Link, Outlet, useLocation } from 'react-router-dom'
import { optionsPath } from '../../lib/markets'

/**
 * 期权栏目的二级导航（TradingView 产品页式标签条）：
 * 期权链 = /options 与 /options/:symbol；概念手册 = /options/learn
 */
export default function OptionsLayout() {
  const { pathname } = useLocation()
  const inLearn = pathname.startsWith(optionsPath.learn())
  const tabs = [
    { to: optionsPath.home, label: '期权链', en: 'Chain', on: !inLearn },
    { to: optionsPath.learn(), label: '概念手册', en: 'Learn', on: inLearn },
  ]
  return (
    <>
      <nav aria-label="期权栏目" className="-mx-4 border-b border-separator px-4">
        <ul className="m-0 flex list-none items-center gap-1 p-0">
          <li className="mr-3 py-2.5 text-sm font-semibold">期权</li>
          {tabs.map((tab) => (
            <li key={tab.to}>
              <Link
                to={tab.to}
                aria-current={tab.on ? 'page' : undefined}
                className={[
                  'relative block px-3 py-2.5 text-sm no-underline transition-colors',
                  tab.on ? 'text-foreground' : 'text-muted hover:text-foreground',
                ].join(' ')}
              >
                {tab.label}
                <span className="ml-1.5 hidden font-mono text-[10px] opacity-60 sm:inline">{tab.en}</span>
                <span className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full ${tab.on ? 'bg-accent' : ''}`} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </>
  )
}
