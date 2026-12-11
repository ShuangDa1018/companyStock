import { Button, Chip, Skeleton } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { Panel } from '../components/ui/Panel'
import { refreshAuth, type User } from '../lib/auth'
import {
  type BillingInfo,
  type InviteInfo,
  type Order,
  type Plan,
  type PlanId,
  copyText,
  createOrder,
  getBilling,
  getInvite,
  getOrder,
  inviteLink,
} from '../lib/billing'
import { t } from '../lib/i18n'
import { formatDate, isForever } from '../lib/membership'

/** 复制按钮：点了显示“已复制”两秒 */
function CopyButton({ text, label }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const id = window.setTimeout(() => setDone(false), 2000)
    return () => window.clearTimeout(id)
  }, [done])
  return (
    <Button size="sm" variant="secondary" onPress={() => void copyText(text).then(setDone)}>
      {done ? t('billing.copied') : (label ?? t('billing.copy'))}
    </Button>
  )
}

// ---- 邀请好友 ----

export function InvitePanel() {
  const [info, setInfo] = useState<InviteInfo | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    getInvite().then(setInfo, (e: Error) => setError(e.message))
  }, [])

  return (
    <Panel title={t('invite.title')}>
      <p className="m-0 text-sm text-muted">{t('invite.rule', { days: info?.rewardDays ?? 7 })}</p>
      {error ? <p className="m-0 mt-3 text-sm text-danger">{error}</p> : null}
      {!info && !error ? <Skeleton className="mt-3 h-10 rounded-lg" /> : null}
      {info ? (
        <>
          <div className="mt-3 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg border border-separator bg-surface-secondary px-3 py-2 text-sm">
              {inviteLink(info.code)}
            </code>
            <CopyButton text={inviteLink(info.code)} label={t('invite.copyLink')} />
          </div>
          <div className="mt-4 flex gap-8">
            <div>
              <div className="num text-2xl font-semibold">{info.count}</div>
              <div className="text-xs text-muted">{t('invite.count')}</div>
            </div>
            <div>
              <div className="num text-2xl font-semibold text-warning">{info.count * info.rewardDays}</div>
              <div className="text-xs text-muted">{t('invite.earnedDays')}</div>
            </div>
          </div>
          {info.recent.length ? (
            <ul className="m-0 mt-4 list-none space-y-1.5 border-t border-separator p-0 pt-3 text-sm">
              {info.recent.map((v) => (
                <li key={v.email + v.createdAt} className="flex justify-between gap-3">
                  <span className="truncate">{v.email}</span>
                  <span className="shrink-0 text-muted">
                    {formatDate(v.createdAt)} · +{info.rewardDays} {t('invite.days')}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </Panel>
  )
}

// ---- 开通会员 ----

const planName = (id: PlanId) => (id === 'year' ? t('billing.plan.year') : t('billing.plan.month'))

function isLive(order: Order) {
  return order.status === 'pending' && new Date(order.expiresAt).getTime() > Date.now()
}

export function UpgradePanel({ user }: { user: User }) {
  const [billing, setBilling] = useState<BillingInfo | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<PlanId | null>(null)
  const [order, setOrder] = useState<Order | null>(null)

  useEffect(() => {
    getBilling().then(
      (data) => {
        setBilling(data)
        // 有没付完的订单就直接接着付
        const live = data.orders.find(isLive)
        if (live) setOrder(live)
      },
      (e: Error) => setError(e.message),
    )
  }, [])

  if (isForever(user.memberUntil)) return null

  async function buy(plan: PlanId) {
    setPending(plan)
    setError('')
    try {
      const res = await createOrder(plan)
      setBilling((b) => (b ? { ...b, pay: res.pay } : b))
      setOrder(res.order)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(null)
    }
  }

  function onDone(next: Order) {
    setBilling((b) => (b ? { ...b, orders: [next, ...b.orders.filter((o) => o.id !== next.id)] } : b))
  }

  const pay = billing?.pay
  const paidOrders = billing?.orders.filter((o) => o.status === 'paid') ?? []

  return (
    <Panel title={user.member ? t('billing.renewTitle') : t('billing.title')}>
      {error ? <p className="m-0 mb-3 text-sm text-danger">{error}</p> : null}
      {!billing && !error ? <Skeleton className="h-32 rounded-lg" /> : null}

      {pay && order && pay.address ? (
        <Checkout
          order={order}
          address={pay.address}
          network={pay.network}
          onBack={() => setOrder(null)}
          onChange={(next) => {
            setOrder(next)
            onDone(next)
          }}
        />
      ) : pay ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {pay.plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                monthPrice={pay.plans.find((p) => p.id === 'month')?.price ?? 0}
                token={pay.token}
                renew={user.member}
                disabled={!pay.enabled || pending !== null}
                pending={pending === plan.id}
                onBuy={() => void buy(plan.id)}
              />
            ))}
          </div>
          <p className="m-0 mt-3 text-xs text-muted">
            {pay.enabled ? t('billing.payNote', { network: pay.network, token: pay.token }) : t('billing.closed')}
          </p>
        </>
      ) : null}

      {paidOrders.length ? (
        <div className="mt-5 border-t border-separator pt-3">
          <h3 className="m-0 text-sm font-medium text-muted">{t('billing.history')}</h3>
          <ul className="m-0 mt-2 list-none space-y-1.5 p-0 text-sm">
            {paidOrders.map((o) => (
              <li key={o.id} className="flex justify-between gap-3">
                <span>
                  {planName(o.plan)} · <span className="num">{o.amount}</span> USDT
                </span>
                <span className="text-muted">{formatDate(o.paidAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Panel>
  )
}

function PlanCard({
  plan,
  monthPrice,
  token,
  renew,
  disabled,
  pending,
  onBuy,
}: {
  plan: Plan
  monthPrice: number
  token: string
  renew: boolean
  disabled: boolean
  pending: boolean
  onBuy: () => void
}) {
  const saved = monthPrice * plan.months - plan.price
  const best = plan.id === 'year'
  return (
    <div className={`rounded-xl border p-4 ${best ? 'border-warning/60 bg-warning/5' : 'border-separator'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{planName(plan.id)}</span>
        {saved > 0 ? (
          <Chip size="sm" color="warning" variant="soft">
            {t('billing.save', { amount: saved, token })}
          </Chip>
        ) : null}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="num text-3xl font-semibold">{plan.price}</span>
        <span className="text-sm text-muted">
          {token} / {plan.months === 12 ? t('billing.perYear') : t('billing.perMonth')}
        </span>
      </div>
      {plan.months === 12 ? (
        <p className="m-0 mt-1 text-xs text-muted">{t('billing.monthly', { amount: (plan.price / 12).toFixed(2), token })}</p>
      ) : (
        <p className="m-0 mt-1 text-xs text-transparent select-none">.</p>
      )}
      {/* 会员同款金色按钮 */}
      <button type="button" className="btn-glow btn-member mt-3 w-full cursor-pointer border-0 px-5 py-2.5 text-sm" disabled={disabled} aria-busy={pending} onClick={onBuy}>
        {pending ? '…' : renew ? t('billing.renew') : t('billing.buy')}
      </button>
    </div>
  )
}

/** 倒计时 mm:ss */
function useCountdown(until: string) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const left = Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000))
  return { left, text: `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}` }
}

function Checkout({
  order,
  address,
  network,
  onBack,
  onChange,
}: {
  order: Order
  address: string
  network: string
  onBack: () => void
  onChange: (order: Order) => void
}) {
  const { left, text } = useCountdown(order.expiresAt)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  // 待支付时每 5 秒问一次状态；付款成功后刷新会员信息
  useEffect(() => {
    if (order.status !== 'pending') return
    const id = window.setInterval(() => {
      getOrder(order.id).then(
        ({ order: next }) => {
          if (next.status !== order.status) {
            onChangeRef.current(next)
            if (next.status === 'paid') void refreshAuth()
          }
        },
        () => undefined,
      )
    }, 5000)
    return () => window.clearInterval(id)
  }, [order.id, order.status])

  if (order.status === 'paid') {
    return (
      <div className="rounded-xl border border-success/40 bg-success/5 p-5 text-center">
        <div className="text-3xl text-success">✓</div>
        <p className="m-0 mt-2 font-medium">{t('billing.success', { plan: planName(order.plan) })}</p>
        <Button className="mt-4" variant="secondary" onPress={onBack}>
          {t('billing.back')}
        </Button>
      </div>
    )
  }

  if (order.status === 'expired') {
    return (
      <div className="rounded-xl border border-separator p-5 text-center">
        <p className="m-0 font-medium">{t('billing.expired')}</p>
        <p className="m-0 mt-1 text-sm text-muted">{t('billing.expiredHint')}</p>
        <Button className="mt-4" variant="secondary" onPress={onBack}>
          {t('billing.reorder')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">{t('billing.checkoutTitle', { plan: planName(order.plan) })}</span>
        <span className="text-sm text-muted">
          {left > 0 ? t('billing.timeLeft', { time: text }) : t('billing.waitingLate')}
        </span>
      </div>

      <div className="rounded-xl border border-separator bg-surface-secondary/50 p-4">
        <div className="text-xs text-muted">{t('billing.amount')}</div>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="num text-3xl font-semibold text-warning">
            {order.amount} <span className="text-base font-normal text-muted">USDT</span>
          </span>
          <CopyButton text={order.amount} />
        </div>
        <div className="mt-4 text-xs text-muted">{t('billing.address', { network })}</div>
        <div className="mt-1 flex items-center gap-3">
          <code className="min-w-0 flex-1 text-sm break-all">{address}</code>
          <CopyButton text={address} />
        </div>
      </div>

      <ul className="m-0 list-disc space-y-1 pl-5 text-sm text-muted">
        <li>
          <span className="text-warning">{t('billing.warnAmount')}</span>
        </li>
        <li>{t('billing.warnNetwork', { network })}</li>
        <li>{t('billing.warnAuto')}</li>
      </ul>

      <div className="flex items-center justify-between gap-3 border-t border-separator pt-3">
        <span className="flex items-center gap-2 text-sm text-muted">
          <span className="size-2 animate-pulse rounded-full bg-warning" aria-hidden />
          {t('billing.waiting')}
        </span>
        <Button size="sm" variant="ghost" onPress={onBack}>
          {t('billing.back')}
        </Button>
      </div>
    </div>
  )
}
