export type RecentCompany = {
  secid: string
  name: string
  code: string
  exchange: string
}

const KEY = 'digao.recent'

export function readRecent(): RecentCompany[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as RecentCompany[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && item.secid && item.name).slice(0, 6)
  } catch {
    return []
  }
}

export function remember(item: RecentCompany) {
  const next = [item, ...readRecent().filter((entry) => entry.secid !== item.secid)].slice(0, 6)
  localStorage.setItem(KEY, JSON.stringify(next))
}
