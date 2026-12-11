import { useCallback, useEffect, useState } from 'react'

/** 后端报错时 body 是 { error }；401 / 403 单独区分，页面据此跳登录或提示没权限 */
export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, { credentials: 'same-origin', ...init })
  } catch {
    throw new ApiError('网络错误，后端可能没启动', 0)
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string; code?: string }) | null
  if (!response.ok) throw new ApiError(data?.error || `请求失败（${response.status}）`, response.status)
  return data as T
}

export const getJson = <T,>(path: string) => request<T>(path)

/** 写操作只发 JSON（后端拒收表单，防跨站请求） */
export const postJson = <T = unknown,>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })

export type Loaded<T> = { data?: T; error: ApiError | null; loading: boolean; reload: () => void }

/** 读一个 GET 接口；path 变了重新请求；refreshMs 定时刷新（不清空已有数据） */
export function useGet<T>(path: string | null, refreshMs?: number): Loaded<T> {
  const [state, setState] = useState<{ data?: T; error: ApiError | null; loading: boolean }>({ error: null, loading: path != null })
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!path) return
    let alive = true
    setState((prev) => ({ ...prev, loading: true }))
    getJson<T>(path)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error: ApiError) => alive && setState((prev) => ({ ...prev, error, loading: false })))
    return () => {
      alive = false
    }
  }, [path, tick])

  useEffect(() => {
    if (!path || !refreshMs) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload()
    }, refreshMs)
    return () => window.clearInterval(id)
  }, [path, refreshMs, reload])

  return { ...state, reload }
}
