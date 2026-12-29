import { Link, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Header } from './Header'
import { useRevealOnScroll } from '../../hooks/useRevealOnScroll'
import { t } from '../../lib/i18n'

export function AppShell() {
  const { pathname, hash } = useLocation()
  useRevealOnScroll()

  // 换页回到顶部；带 #锚点 时滚到对应元素（页面懒加载，等元素出现再滚，最多等 2 秒）
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 })
      return
    }
    let frame = 0
    const deadline = Date.now() + 2000
    const seek = () => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) target.scrollIntoView({ block: 'start' })
      else if (Date.now() < deadline) frame = requestAnimationFrame(seek)
    }
    seek()
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash])

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container-page flex-1 pt-6 pb-20">
        {/* 换页时内容淡入；只按路径变，同页切锚点不重播 */}
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>
      <footer className="border-t border-separator">
        <div className="container-page flex flex-col gap-1 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">{t('layout.appShell.quotesFinancialsComeFrom')}</p>
          <p className="m-0 flex shrink-0 gap-4">
            <Link to="/method" className="text-muted no-underline hover:text-foreground">
              {t('layout.appShell.scoringRules')}
            </Link>
            <Link to="/learn" className="text-muted no-underline hover:text-foreground">
              {t('layout.appShell.options101')}
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <img src="/favicon.svg" alt="" width={14} height={14} />
              {t('brand.name')}
            </span>
          </p>
        </div>
      </footer>
    </div>
  )
}
