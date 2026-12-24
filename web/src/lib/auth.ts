import { useSyncExternalStore } from 'react'
import { type MessageKey, t } from './i18n'

/**
 * 登录状态。会话在 HttpOnly Cookie 里，前端拿不到令牌，只通过 /api/auth/me 知道“现在是谁”。
 * 应用启动时请求一次，登录、注册、退出后更新。
 */
export type User = {
  id: number
  email: string
  name: string
  hasGoogle: boolean
  createdAt: string
  /** 现在是否有效会员（由后台设置，到期自动失效） */
  member: boolean
  /** 会员到期时间 RFC3339；不是会员时没有 */
  memberUntil?: string
  /** 后台管理员（ADMIN_EMAILS），能看所有会员内容 */
  isAdmin?: boolean
}

type AuthState = {
  /** 还没问过服务端时为 true */
  loading: boolean
  user: User | null
  /** email：开启了邮箱验证码（注册要验证码、可以找回密码） */
  providers: { google: boolean; email: boolean }
}

let state: AuthState = { loading: true, user: null, providers: { google: false, email: false } }
const listeners = new Set<() => void>()

function set(next: Partial<AuthState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

/** 后端的错误码 → 文案 key */
const ERRORS: Record<string, MessageKey> = {
  invalidEmail: 'auth.error.invalidEmail',
  weakPassword: 'auth.error.weakPassword',
  emailTaken: 'auth.error.emailTaken',
  wrongCredentials: 'auth.error.wrongCredentials',
  useGoogle: 'auth.error.useGoogle',
  tooManyAttempts: 'auth.error.tooManyAttempts',
  google: 'auth.error.google',
  googleCancelled: 'auth.error.googleCancelled',
  googleDisabled: 'auth.error.googleDisabled',
  disabled: 'auth.error.disabled',
  badCode: 'auth.error.badCode',
  codeCooldown: 'auth.error.codeCooldown',
  mailFailed: 'auth.error.mailFailed',
  emailDisabled: 'auth.error.emailDisabled',
}

export function authErrorText(code: string | null | undefined): string {
  const key = code ? ERRORS[code] : undefined
  return key ? t(key) : t('auth.error.server')
}

export class AuthError extends Error {}

async function post<T>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
      credentials: 'same-origin',
    })
  } catch {
    throw new AuthError(t('api.networkErrorTryAgain'))
  }
  const data = (await response.json().catch(() => null)) as (T & { code?: string }) | null
  if (!response.ok) throw new AuthError(authErrorText(data?.code))
  return data as T
}

export async function refreshAuth() {
  try {
    const response = await fetch('/api/auth/me', { credentials: 'same-origin' })
    if (!response.ok) throw new Error(String(response.status))
    const data = (await response.json()) as { user: User | null; providers: Partial<AuthState['providers']> }
    set({ loading: false, user: data.user, providers: { google: !!data.providers?.google, email: !!data.providers?.email } })
  } catch {
    // 后端没起或网络问题：当作未登录，不挡页面
    set({ loading: false, user: null })
  }
}

export async function login(email: string, password: string) {
  const data = await post<{ user: User }>('/api/auth/login', { email, password })
  set({ user: data.user })
}

export async function register(email: string, password: string, name: string, code: string) {
  const data = await post<{ user: User }>('/api/auth/register', { email, password, name, code })
  set({ user: data.user })
}

/** 发邮箱验证码，返回多少秒后才能再发 */
export async function sendEmailCode(email: string, purpose: 'register' | 'reset'): Promise<number> {
  const data = await post<{ cooldown?: number }>('/api/auth/email-code', { email, purpose })
  return data.cooldown ?? 60
}

/** 用验证码重置密码；成功后后端踢掉旧会话并直接登录 */
export async function resetPassword(email: string, code: string, password: string) {
  const data = await post<{ user: User }>('/api/auth/reset-password', { email, code, password })
  set({ user: data.user })
}

export async function logout() {
  await post('/api/auth/logout').catch(() => undefined)
  set({ user: null })
}

/** Google 登录走整页跳转（OAuth 重定向），回来时后端已经设好 Cookie */
export function googleLoginHref(next: string) {
  return `/api/auth/google?next=${encodeURIComponent(next)}`
}

/** 登录后跳回的站内路径，只接受 / 开头的相对路径 */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (next.startsWith('/login')) return '/'
  return next
}

/** 显示名：没填昵称时用邮箱 @ 前面的部分 */
export function displayName(user: User): string {
  return user.name || user.email.split('@')[0]
}
