import { Link, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Header } from './Header'
import { t } from '../../lib/i18n'

export function AppShell() {
  const { pathname } = useLocation()

  // 换页回到顶部（同页锚点跳转不受影响）
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container-page flex-1 pt-6 pb-20">
        <Outlet />
      </main>
      <footer className="border-t border-separator">
        <div className="container-page flex flex-col gap-1 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            {t('layout.appShell.quotesFinancialsComeFrom')}
          </p>
          <p className="m-0 flex shrink-0 gap-4">
            <Link to="/method" className="text-muted no-underline hover:text-foreground">
              {t('layout.appShell.scoringRules')}
            </Link>
            <Link to="/learn" className="text-muted no-underline hover:text-foreground">
              {t('layout.appShell.options101')}
            </Link>
            <span>稳票</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
