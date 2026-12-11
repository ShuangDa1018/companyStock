import { useSyncExternalStore } from 'react'
import { getJson, postJson } from './api'

/** 登录状态：和主站共用 /api/auth/* 和同一个 Cookie；isAdmin 由后端按 ADMIN_EMAILS 判断 */
export type User = { id: number; email: string; name: string; isAdmin?: boolean }
type State = { loading: boolean; user: User | null; google: boolean }

let state: State = { loading: true, user: null, google: false }
const listeners = new Set<() => void>()
const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export function useAuth(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export async function refreshAuth() {
  try {
    const data = await getJson<{ user: User | null; providers: { google: boolean } }>('/api/auth/me')
    set({ loading: false, user: data.user, google: data.providers.google })
  } catch {
    set({ loading: false, user: null })
  }
}

const LOGIN_ERRORS: Record<string, string> = {
  wrongCredentials: '邮箱或密码不对',
  useGoogle: '这个账号是用 Google 注册的，请用 Google 登录',
  tooManyAttempts: '尝试次数太多，稍后再试',
  disabled: '这个账号已被停用',
}

export async function login(email: string, password: string) {
  try {
    const data = await postJson<{ user: User }>('/api/auth/login', { email, password })
    set({ user: data.user })
    await refreshAuth() // isAdmin 以 /me 为准
  } catch (error) {
    const message = (error as Error).message
    throw new Error(LOGIN_ERRORS[message] ?? message)
  }
}

export async function logout() {
  await postJson('/api/auth/logout').catch(() => undefined)
  set({ user: null })
}

/** Google 登录走主站的 OAuth 流程，回来时跳回后台 */
export const googleHref = () => `/api/auth/google?next=${encodeURIComponent('/admin/')}`
