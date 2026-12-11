import { useState } from 'react'
import { ErrorText, Loading, PageTitle } from '../components/Layout'
import { postJson, useGet } from '../lib/api'
import { time } from '../lib/format'
import type { AdminOrder, OrderPage, OrderStatus } from '../lib/types'

const PAGE_SIZE = 50

const FILTERS = [
  { id: '', label: '全部' },
  { id: 'pending', label: '待支付' },
  { id: 'paid', label: '已支付' },
  { id: 'expired', label: '已过期' },
] as const
type Filter = (typeof FILTERS)[number]['id']

const PLAN = { month: '月度', year: '年度' } as const

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: '待支付', className: 'text-warn' },
  paid: { label: '已支付', className: 'text-good' },
  expired: { label: '已过期', className: 'text-muted' },
}

/** TRC20 交易在 Tronscan 上的链接 */
const txUrl = (hash: string) => `https://tronscan.org/#/transaction/${hash}`

/**
 * 充值订单。链上自动确认的会标“链上”；用户转错金额、过期后才付等情况，
 * 核对过收款地址的到账记录后在这里手动确认（填交易哈希可防止同一笔钱确认两张单）。
 */
export default function Orders() {
  const [filter, setFilter] = useState<Filter>('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const { data, error, reload } = useGet<OrderPage>(`/api/admin/orders?page=${page}${filter ? `&status=${filter}` : ''}`, 30_000)
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  const confirm = async (order: AdminOrder) => {
    const hash = window.prompt(
      `手动确认订单 #${order.id}：${order.email}，${PLAN[order.plan]}，${order.amount} USDT。\n\n请先在钱包里核对到账。可填交易哈希（选填，防止同一笔钱确认两次）：`,
      '',
    )
    if (hash === null) return
    setBusy(order.id)
    setMessage('')
    try {
      await postJson('/api/admin/orders/confirm', { id: order.id, txHash: hash.trim() })
      setMessage(`订单 #${order.id} 已确认，会员已延长。`)
      reload()
    } catch (err) {
      setMessage((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageTitle title="订单" hint="USDT（TRC20）充值，每 20 秒自动对一次链上到账" />
      {data ? (
        <div className="mb-4 grid grid-cols-3 gap-3 sm:max-w-xl">
          {[
            ['累计收入', `${data.revenue} U`],
            ['已支付', String(data.paid)],
            ['待支付', String(data.pending)],
          ].map(([label, value]) => (
            <div key={label} className="panel p-3">
              <div className="text-xs text-muted">{label}</div>
              <div className="num mt-1 text-xl font-semibold">{value}</div>
            </div>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-1">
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
        {data ? <span className="ml-2 text-xs text-muted">共 {data.total} 张</span> : null}
      </div>
      {message ? <p className="mt-2 text-sm text-warn">{message}</p> : null}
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
                  {['#', '用户', '套餐', '金额 (USDT)', '状态', '下单时间', '支付时间', '确认方式', ''].map((h, i) => (
                    <th key={i} className="px-3 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-b-0">
                    <td className="num px-3 py-2 text-muted">{o.id}</td>
                    <td className="px-3 py-2">
                      {o.email}
                      <span className="ml-1.5 text-xs text-muted">#{o.userId}</span>
                    </td>
                    <td className="px-3 py-2">{PLAN[o.plan] ?? o.plan}</td>
                    <td className="num px-3 py-2 font-medium">{o.amount}</td>
                    <td className={`px-3 py-2 text-xs ${STATUS[o.status].className}`}>{STATUS[o.status].label}</td>
                    <td className="num px-3 py-2 text-xs whitespace-nowrap">{time(o.createdAt)}</td>
                    <td className="num px-3 py-2 text-xs whitespace-nowrap">{time(o.paidAt)}</td>
                    <td className="px-3 py-2 text-xs">
                      {o.status !== 'paid' ? (
                        <span className="text-muted">—</span>
                      ) : o.confirmedBy === 'chain' ? (
                        <span className="text-good">链上</span>
                      ) : (
                        <span title={o.confirmedBy}>手动</span>
                      )}
                      {o.txHash ? (
                        <a className="ml-1.5 text-accent" href={txUrl(o.txHash)} target="_blank" rel="noreferrer" title={o.txHash}>
                          交易
                        </a>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {o.status !== 'paid' ? (
                        <button type="button" className="btn text-xs" disabled={busy === o.id} onClick={() => confirm(o)}>
                          确认到账
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length ? <p className="m-0 p-4 text-sm text-muted">没有订单。</p> : null}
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
