import { useState } from 'react'
import { ErrorText, Loading, PageTitle } from '../components/Layout'
import { postJson, useGet } from '../lib/api'
import { MemberDialog } from '../components/MemberDialog'
import { day, isForever, time } from '../lib/format'
import type { AdminUser, UserPage } from '../lib/types'

const PAGE_SIZE = 50

const FILTERS = [
  { id: '', label: '全部' },
  { id: 'member', label: '有效会员' },
  { id: 'disabled', label: '已停用' },
] as const
type Filter = (typeof FILTERS)[number]['id']

function MemberCell({ user }: { user: AdminUser }) {
  if (user.member) {
    return <span className="text-good">{isForever(user.memberUntil) ? '永久' : `至 ${day(user.memberUntil)}`}</span>
  }
  if (user.memberUntil) return <span className="text-muted">已过期（{day(user.memberUntil)}）</span>
  return <span className="text-muted">—</span>
}

export default function Users() {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState<Filter>('')
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const path = `/api/admin/users?page=${page}&size=${PAGE_SIZE}${search ? `&q=${encodeURIComponent(search)}` : ''}${filter ? `&filter=${filter}` : ''}`
  const { data, error, reload } = useGet<UserPage>(path)
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  const toggle = async (user: AdminUser) => {
    const disabled = !user.disabled
    if (disabled && !window.confirm(`停用 ${user.email}？对方会立即退出登录，之后无法登录。`)) return
    setBusy(user.id)
    setMessage('')
    try {
      await postJson('/api/admin/users/disable', { id: user.id, disabled })
      reload()
    } catch (err) {
      setMessage((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageTitle title="用户" />
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setPage(1)
          setSearch(query.trim())
        }}
      >
        <input className="input w-72" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索邮箱或昵称" />
        <button type="submit" className="btn">
          搜索
        </button>
        <span className="ml-2 flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`btn text-xs ${filter === f.id ? 'border-accent bg-accent/20' : ''}`}
              onClick={() => {
                setFilter(f.id)
                setPage(1)
              }}
            >
              {f.label}
            </button>
          ))}
        </span>
        {data ? <span className="text-xs text-muted">共 {data.total} 个</span> : null}
      </form>
      {editing ? <MemberDialog user={editing} onClose={() => setEditing(null)} onDone={reload} /> : null}
      {message ? <p className="mt-2 text-sm text-bad">{message}</p> : null}
      <div className="mt-3">
        {error ? (
          <ErrorText error={error} />
        ) : !data ? (
          <Loading />
        ) : (
          <div className="panel overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  {['ID', '账号', '登录方式', '会员', '注册时间', '最近登录', '会话', '状态', ''].map((h, i) => (
                    <th key={i} className="px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-b border-line last:border-b-0">
                    <td className="num px-3 py-2 text-muted">{user.id}</td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{user.email}</div>
                      {user.name ? <div className="text-xs text-muted">{user.name}</div> : null}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted">{[user.hasPassword ? '密码' : null, user.hasGoogle ? 'Google' : null].filter(Boolean).join(' + ')}</td>
                    <td className="num px-3 py-2 text-xs whitespace-nowrap">
                      <MemberCell user={user} />
                    </td>
                    <td className="num px-3 py-2 text-xs whitespace-nowrap">{time(user.createdAt)}</td>
                    <td className="num px-3 py-2 text-xs whitespace-nowrap">{time(user.lastLogin)}</td>
                    <td className="num px-3 py-2">{user.sessions}</td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {user.isAdmin ? <span className="mr-1.5 rounded bg-accent/20 px-1.5 py-0.5">管理员</span> : null}
                      {user.disabled ? <span className="text-bad">已停用</span> : <span className="text-good">正常</span>}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <button type="button" className="btn mr-1.5 text-xs" disabled={user.disabled} title={user.disabled ? '先启用账号' : undefined} onClick={() => setEditing(user)}>
                        会员
                      </button>
                      <button type="button" className={`btn text-xs ${user.disabled ? 'text-good' : 'text-bad'}`} disabled={busy === user.id} onClick={() => toggle(user)}>
                        {user.disabled ? '启用' : '停用'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length ? <p className="m-0 p-4 text-sm text-muted">没有匹配的用户。</p> : null}
          </div>
        )}
      </div>
      {pages > 1 ? (
        <div className="mt-3 flex items-center gap-2 text-sm">
          <button type="button" className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            ←
          </button>
          <span className="num text-muted">
            {page} / {pages}
          </span>
          <button type="button" className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            →
          </button>
        </div>
      ) : null}
    </>
  )
}
