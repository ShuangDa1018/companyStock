import { useState } from 'react'
import { postJson } from '../lib/api'
import { day, isForever } from '../lib/format'
import type { AdminUser } from '../lib/types'

const EXTEND = [
  { months: 1, label: '+1 个月' },
  { months: 3, label: '+3 个月' },
  { months: 6, label: '+6 个月' },
  { months: 12, label: '+1 年' },
]

/**
 * 设置会员：延长（从现有到期日或今天起，取较晚的）、指定到期日、永久、取消。
 * 换算由后端做（/api/admin/users/member），这里只发意图。
 */
export function MemberDialog({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (body: { months?: number; until?: string | null }) => {
    setBusy(true)
    setError('')
    try {
      await postJson('/api/admin/users/member', { id: user.id, ...body })
      onDone()
      onClose()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const status = user.member
    ? isForever(user.memberUntil)
      ? '永久会员'
      : `会员，${day(user.memberUntil)} 到期`
    : user.memberUntil
      ? `会员已于 ${day(user.memberUntil)} 过期`
      : '不是会员'

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div className="panel w-full max-w-md p-5" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-semibold">设置会员</div>
            <div className="mt-0.5 text-sm text-muted">{user.email}</div>
          </div>
          <button type="button" className="btn px-2 py-0.5" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <p className="mt-3 mb-0 text-sm">
          当前：<span className={user.member ? 'text-good' : 'text-muted'}>{status}</span>
        </p>

        <div className="mt-4 text-xs text-muted">延长（{user.member ? '从现有到期日往后加' : '从今天起'}）</div>
        <div className="mt-1.5 grid grid-cols-4 gap-2">
          {EXTEND.map((item) => (
            <button key={item.months} type="button" className="btn" disabled={busy || isForever(user.memberUntil)} onClick={() => submit({ months: item.months })}>
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 text-xs text-muted">指定到期日（当天 23:59 北京时间到期）</div>
        <div className="mt-1.5 flex gap-2">
          <input type="date" className="input flex-1" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
          <button type="button" className="btn" disabled={busy || !date} onClick={() => submit({ until: date })}>
            设为到期日
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-primary" disabled={busy || isForever(user.memberUntil)} onClick={() => submit({ until: 'forever' })}>
            设为永久会员
          </button>
          {user.member ? (
            <button
              type="button"
              className="btn text-bad"
              disabled={busy}
              onClick={() => window.confirm(`取消 ${user.email} 的会员？立即生效。`) && submit({ until: null })}
            >
              取消会员
            </button>
          ) : null}
        </div>
        {error ? <p className="mt-3 mb-0 text-sm text-bad">{error}</p> : null}
      </div>
    </div>
  )
}
