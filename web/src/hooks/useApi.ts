import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchCached, fetchFresh, isAbort, peekCache } from '../lib/api'
import { t } from '../lib/i18n'

export type ApiState<T> = {
  data: T | undefined
  error: string
  loading: boolean
}

export type LiveApiState<T> = ApiState<T> & {
  /** 后台刷新中（已有数据时不清空，不闪 loading） */
  refreshing: boolean
  /** 最近一次拿到数据的时间 */
  updatedAt: number | null
  /** 立即强制刷新 */
  reload: () => void
}

type Options = {
  /** 自动刷新间隔（毫秒）；null/0 不刷新。页面在后台时暂停，切回来若已过期立即补一次 */
  refreshMs?: number | null
}

/**
 * 读取一个 GET 接口。path 为 null 时不请求。
 * 命中缓存时首帧就有数据，不闪 loading。
 */
export function useApi<T>(path: string | null, { refreshMs = null }: Options = {}): LiveApiState<T> {
  const [state, setState] = useState<
    ApiState<T> & { path: string | null; refreshing: boolean; updatedAt: number | null }
  >(() => {
    const cached = path ? peekCache<T>(path) : undefined
    return {
      path,
      data: cached,
      error: '',
      loading: path != null && cached === undefined,
      refreshing: false,
      updatedAt: cached === undefined ? null : Date.now(),
    }
  })

  // path 变化时同步重置，避免渲染出上一个 path 的数据
  if (state.path !== path) {
    const cached = path ? peekCache<T>(path) : undefined
    setState({
      path,
      data: cached,
      error: '',
      loading: path != null && cached === undefined,
      refreshing: false,
      updatedAt: cached === undefined ? null : Date.now(),
    })
  }

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    fetchCached<T>(path, controller.signal)
      .then((data) => setState((prev) => ({ ...prev, path, data, error: '', loading: false, updatedAt: Date.now() })))
      .catch((reason: unknown) => {
        if (isAbort(reason)) return
        setState((prev) => ({
          ...prev,
          path,
          data: undefined,
          error: reason instanceof Error ? reason.message : t('useApi.failedLoad'),
          loading: false,
        }))
      })
    return () => controller.abort()
  }, [path])

  const busy = useRef(false)
  const reload = useCallback(() => {
    if (!path || busy.current) return
    busy.current = true
    setState((prev) => (prev.path === path ? { ...prev, refreshing: true } : prev))
    fetchFresh<T>(path)
      .then((data) =>
        setState((prev) =>
          prev.path === path ? { ...prev, data, error: '', refreshing: false, updatedAt: Date.now() } : prev,
        ),
      )
      // 后台刷新失败时保留旧数据，只结束刷新状态
      .catch(() => setState((prev) => (prev.path === path ? { ...prev, refreshing: false } : prev)))
      .finally(() => {
        busy.current = false
      })
  }, [path])

  const updatedAt = state.updatedAt
  useEffect(() => {
    if (!path || !refreshMs) return
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      if (updatedAt != null && Date.now() - updatedAt < refreshMs - 500) return
      reload()
    }
    const timer = window.setInterval(tick, Math.min(refreshMs, 5000))
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [path, refreshMs, reload, updatedAt])

  return {
    data: state.data,
    error: state.error,
    loading: state.loading,
    refreshing: state.refreshing,
    updatedAt: state.updatedAt,
    reload,
  }
}
