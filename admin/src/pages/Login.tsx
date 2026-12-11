import { useState } from 'react'
import { googleHref, login, logout, useAuth } from '../lib/auth'
import { siteUrl } from '../lib/format'

/** 后台登录：和主站同一套账号；只有 ADMIN_EMAILS 里的账号能进 */
export default function Login({ forbidden = false }: { forbidden?: boolean }) {
  const { user, google } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="panel w-full max-w-sm p-6">
        <div className="text-lg font-bold">投研社 · 后台管理</div>
        {forbidden ? (
          <>
            <p className="mt-4 text-sm">
              <span className="text-muted">当前账号</span> {user?.email} <span className="text-muted">没有后台权限。</span>
            </p>
            <p className="text-xs text-muted">管理员由后端环境变量 ADMIN_EMAILS 指定。</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn" onClick={() => void logout()}>
                换个账号
              </button>
              <a href={siteUrl('/')} className="btn no-underline">
                返回前台
              </a>
            </div>
          </>
        ) : (
          <form
            className="mt-5 space-y-3"
            onSubmit={async (event) => {
              event.preventDefault()
              setBusy(true)
              setError('')
              try {
                await login(email.trim(), password)
              } catch (err) {
                setError((err as Error).message)
              } finally {
                setBusy(false)
              }
            }}
          >
            <input className="input w-full" type="email" placeholder="邮箱" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="input w-full" type="password" placeholder="密码" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {error ? <p className="m-0 text-sm text-bad">{error}</p> : null}
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? '登录中…' : '登录'}
            </button>
            {google ? (
              <a href={googleHref()} className="btn block w-full text-center no-underline">
                用 Google 登录
              </a>
            ) : null}
          </form>
        )}
      </div>
    </div>
  )
}
