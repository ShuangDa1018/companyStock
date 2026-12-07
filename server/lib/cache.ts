/**
 * 服务端内存缓存
 * - TTL 过期
 * - 条目上限（按插入顺序淘汰最旧的，近似 LRU）
 * - 同 key 并发请求合并：首页 8 只股票 / 多个标签页同时打开同一家公司时，
 *   上游数据源只会被请求一次
 * - 失败结果不缓存
 */
type Entry = { at: number; ttl: number; data: unknown }

const MAX_ENTRIES = 500
const store = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()

export async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key)
  if (hit && Date.now() - hit.at < hit.ttl) {
    // 命中后挪到末尾，保持“最近使用”顺序
    store.delete(key)
    store.set(key, hit)
    return hit.data as T
  }

  const pending = inflight.get(key)
  if (pending) return pending as Promise<T>

  const task = load()
    .then((data) => {
      store.delete(key)
      store.set(key, { at: Date.now(), ttl, data })
      while (store.size > MAX_ENTRIES) {
        const oldest = store.keys().next().value
        if (oldest === undefined) break
        store.delete(oldest)
      }
      return data
    })
    .finally(() => inflight.delete(key))
  inflight.set(key, task)
  return task
}
