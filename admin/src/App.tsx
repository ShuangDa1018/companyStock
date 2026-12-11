import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { refreshAuth, useAuth } from './lib/auth'
import Jobs from './pages/Jobs'
import Login from './pages/Login'
import Orders from './pages/Orders'
import Overview from './pages/Overview'
import Quality from './pages/Quality'
import Users from './pages/Users'

/**
 * 投研社后台管理。权限以后端为准：/api/admin/* 只对 ADMIN_EMAILS 里的账号开放（否则 401 / 403），
 * 这里的拦截只是为了不给没权限的人看空页面。
 */
export default function App() {
  const { loading, user } = useAuth()
  useEffect(() => {
    void refreshAuth()
  }, [])

  if (loading) return <p className="p-8 text-sm text-muted">加载中…</p>
  if (!user) return <Login />
  if (!user.isAdmin) return <Login forbidden />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="users" element={<Users />} />
        <Route path="orders" element={<Orders />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="quality" element={<Quality />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
