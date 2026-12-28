/**
 * 前端数据层
 * - getJson：统一错误文案
 * - fetchCached：带 TTL 的内存缓存 + 同 key 并发请求合并，
 *   来回切页面时直接命中缓存，不再重复打数据源。
 */

import { isEn, t } from './i18n'

/** 服务端报错是中文；英文模式下换成通用英文说明 */
function errorText(message: string | undefined): string {
  if (!message) return t('api.requestFailed')
  if (isEn() && /[\u4e00-\u9fff]/.test(message)) return 'The data source is unavailable right now. Try again later.'
  return message
}

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, { signal })
  } catch (error) {
    if (isAbort(error)) throw error
    throw new ApiError(t('api.networkErrorTryAgain'), 0)
  }
  let data: (T & { error?: string }) | null = null
  try {
    data = (await response.json()) as T & { error?: string }
  } catch {
    throw new ApiError(
      t('api.dataSourceReturnedUnreadable'),
      response.status,
    )
  }
  if (!response.ok) throw new ApiError(errorText(data?.error), response.status)
  return data
}

type Entry = { at: number; data: unknown }

const store = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()
const MAX_ENTRIES = 80

/** 不同接口的缓存时长（毫秒）。按路径前缀匹配。 */
const TTL: [prefix: string, ms: number][] = [
  ['/api/quotes', 15_000],
  ['/api/company', 45_000],
  ['/api/insight', 300_000],
  ['/api/news', 180_000],
  ['/api/english', 3_600_000],
  ['/api/chart', 60_000],
  ['/api/search', 60_000],
  ['/api/options', 60_000],
  ['/api/ranking', 60_000],
  ['/api/heatmap', 60_000],
  ['/api/industries', 60_000],
]

function ttlOf(path: string): number {
  return TTL.find(([prefix]) => path.startsWith(prefix))?.[1] ?? 30_000
}

export function peekCache<T>(path: string): T | undefined {
  const hit = store.get(path)
  if (!hit) return undefined
  if (Date.now() - hit.at > ttlOf(path)) {
    store.delete(path)
    return undefined
  }
  return hit.data as T
}

/**
 * 带缓存的请求。调用方的 signal 只影响“是否还关心结果”，
 * 不会中断共享的底层请求，避免一个组件卸载把别人的请求也取消。
 */
export async function fetchCached<T>(path: string, signal?: AbortSignal): Promise<T> {
  const cached = peekCache<T>(path)
  if (cached !== undefined) return cached

  let task = inflight.get(path) as Promise<T> | undefined
  if (!task) {
    task = getJson<T>(path)
      .then((data) => {
        store.set(path, { at: Date.now(), data })
        if (store.size > MAX_ENTRIES) {
          const oldest = store.keys().next().value
          if (oldest) store.delete(oldest)
        }
        return data
      })
      .finally(() => inflight.delete(path))
    inflight.set(path, task)
  }

  if (!signal) return task
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'))
    if (signal.aborted) return onAbort()
    signal.addEventListener('abort', onAbort, { once: true })
    task.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort))
  })
}

/** 跳过内存缓存强制请求一次（定时刷新用），结果写回缓存。 */
export async function fetchFresh<T>(path: string, signal?: AbortSignal): Promise<T> {
  const data = await getJson<T>(path, signal)
  store.set(path, { at: Date.now(), data })
  return data
}

export const api = {
  search: (q: string) => `/api/search?q=${encodeURIComponent(q)}`,
  quotes: (secids: string[]) => `/api/quotes?secids=${secids.map(encodeURIComponent).join(',')}`,
  company: (secid: string) => `/api/company?secid=${encodeURIComponent(secid)}`,
  chain: (secid: string) => `/api/chain?secid=${encodeURIComponent(secid)}`,
  insight: (secid: string) => `/api/insight?secid=${encodeURIComponent(secid)}`,
  news: (secid: string, lang: 'zh' | 'en' = 'zh') =>
    `/api/news?secid=${encodeURIComponent(secid)}${lang === 'en' ? '&lang=en' : ''}`,
  english: (secid: string) => `/api/english?secid=${encodeURIComponent(secid)}`,
  chart: (secid: string, range: string) =>
    `/api/chart?secid=${encodeURIComponent(secid)}&range=${encodeURIComponent(range)}`,
  ranking: (market: 'us' | 'cn') => `/api/ranking?market=${market}`,
  heatmap: (market: 'us' | 'cn') => `/api/heatmap?market=${market}`,
  industries: (market: 'us' | 'cn') => `/api/industries?market=${market}`,
  options: (symbol: string, month?: string | null) =>
    `/api/options?symbol=${encodeURIComponent(symbol)}${month ? `&month=${encodeURIComponent(month)}` : ''}`,
}
