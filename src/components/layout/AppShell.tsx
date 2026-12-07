import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Header } from './Header'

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
          <p className="m-0">行情和财务来自公开披露，数字可能延迟。买入评分按固定规则计算，用来把一家公司读清楚，不是买卖指令。</p>
          <p className="m-0 shrink-0">稳票 · 公司研究</p>
        </div>
      </footer>
    </div>
  )
}
