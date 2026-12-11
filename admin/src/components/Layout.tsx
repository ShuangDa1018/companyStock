import { NavLink, Outlet } from 'react-router-dom'
import { logout, useAuth } from '../lib/auth'
import { siteUrl } from '../lib/format'

const NAV = [
  { to: '/', label: '概览', end: true },
  { to: '/users', label: '用户' },
  { to: '/orders', label: '订单' },
  { to: '/jobs', label: '数据任务' },
  { to: '/quality', label: '数据质量' },
]

export function Layout() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-52 shrink-0 flex-col border-r border-line bg-panel">
        <div className="px-5 py-4">
          <div className="text-base font-bold">投研社</div>
          <div className="text-xs text-muted">后台管理</div>
        </div>
        <nav className="flex flex-col gap-0.5 px-2">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm no-underline ${isActive ? 'bg-accent/20 text-fg' : 'text-muted hover:bg-panel-2 hover:text-fg'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-2 border-t border-line p-4 text-xs">
          <a href={siteUrl('/')} className="block text-muted no-underline hover:text-fg">
            ← 返回前台
          </a>
          <div className="truncate text-muted" title={user?.email}>
            {user?.email}
          </div>
          <button type="button" className="btn w-full" onClick={() => void logout()}>
            退出登录
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}

export function PageTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <header className="mb-5">
      <h1 className="m-0 text-xl font-semibold">{title}</h1>
      {hint ? <p className="m-0 mt-1 max-w-3xl text-sm text-muted">{hint}</p> : null}
    </header>
  )
}

export function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="m-0 text-base font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function Loading() {
  return <div className="h-32 animate-pulse rounded-lg bg-panel" />
}

export function ErrorText({ error }: { error: Error }) {
  return <p className="text-sm text-bad">{error.message}</p>
}
