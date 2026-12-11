import { type MessageKey, t } from './i18n'

/**
 * 邀请与充值。
 * - 邀请：链接 /?ref=邀请码。进站时把 ref 写进 Cookie wp_ref（30 天），后端在新账号注册时读它给邀请人加会员。
 * - 充值：USDT（TRC20），下单拿到一个带小数尾巴的唯一金额，转账后后端自动对账。
 */

const REF_COOKIE = 'wp_ref'

/** 应用启动时调用：URL 带 ?ref= 就记下来，并从地址栏去掉 */
export function captureInviteRef() {
  const url = new URL(window.location.href)
  const ref = url.searchParams.get('ref')?.trim().toLowerCase()
  if (!ref) return
  if (/^[a-z0-9]{8}$/.test(ref)) {
    document.cookie = `${REF_COOKIE}=${ref}; Max-Age=${30 * 86_400}; Path=/; SameSite=Lax`
  }
  url.searchParams.delete('ref')
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
}

export const inviteLink = (code: string) => `${window.location.origin}/?ref=${code}`

export type InviteInfo = {
  code: string
  count: number
  rewardDays: number
  recent: { email: string; createdAt: string }[]
}

export type PlanId = 'month' | 'year'
export type Plan = { id: PlanId; price: number; months: number }
export type PayInfo = { enabled: boolean; network: string; token: string; address?: string; plans: Plan[] }
export type OrderStatus = 'pending' | 'paid' | 'expired'
export type Order = {
  id: number
  plan: PlanId
  /** 要转的精确金额，如 "10.0437" */
  amount: string
  status: OrderStatus
  txHash?: string
  createdAt: string
  expiresAt: string
  paidAt?: string
}
export type BillingInfo = { pay: PayInfo; orders: Order[] }

const ERRORS: Record<string, MessageKey> = {
  payDisabled: 'billing.error.payDisabled',
  badPlan: 'billing.error.badPlan',
  tooManyOrders: 'billing.error.tooManyOrders',
  tooManyAttempts: 'auth.error.tooManyAttempts',
  loginRequired: 'billing.error.loginRequired',
}

export class BillingError extends Error {}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    })
  } catch {
    throw new BillingError(t('api.networkErrorTryAgain'))
  }
  const data = (await response.json().catch(() => null)) as (T & { code?: string }) | null
  if (!response.ok || !data) {
    const key = data?.code ? ERRORS[data.code] : undefined
    throw new BillingError(key ? t(key) : t('auth.error.server'))
  }
  return data
}

export const getInvite = () => request<InviteInfo>('/api/invite')
export const getBilling = () => request<BillingInfo>('/api/billing')
export const createOrder = (plan: PlanId) => request<{ order: Order; pay: PayInfo }>('/api/billing/orders', { plan })
export const getOrder = (id: number) => request<{ order: Order }>(`/api/billing/orders/${id}`)

/** 复制到剪贴板；不支持时退回选中文本的老办法 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    el.remove()
    return ok
  }
}
