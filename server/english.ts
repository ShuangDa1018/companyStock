/**
 * 美股英文模式的数据：东方财富给的是中文翻译，英文模式改用 Nasdaq 的原文。
 * - 公司简介、行业、板块：Nasdaq company-profile
 * - 新闻：Nasdaq 个股新闻（标题、来源、日期、原文链接）
 */
import type { NewsItem, UsEnglish } from '../shared/types'
import { cached } from './lib/cache'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`Nasdaq ${res.status}`)
  return res.json()
}

const text = (value: unknown): string | null => {
  const raw = (value as { value?: unknown } | null)?.value
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null
}

export async function loadUsEnglish(symbol: string): Promise<UsEnglish> {
  return cached(`en:profile:${symbol}`, 24 * 3600_000, async () => {
    const json = (await getJson(
      `https://api.nasdaq.com/api/company/${encodeURIComponent(symbol)}/company-profile`,
    )) as {
      data?: Record<string, unknown> | null
    }
    const data = json.data ?? {}
    return {
      name: text(data.CompanyName),
      description: text(data.CompanyDescription),
      industry: text(data.Industry),
      sector: text(data.Sector),
      url: text(data.CompanyUrl),
    }
  })
}

const MONTHS: Record<string, string> = {
  Jan: '01',
  Feb: '02',
  Mar: '03',
  Apr: '04',
  May: '05',
  Jun: '06',
  Jul: '07',
  Aug: '08',
  Sep: '09',
  Oct: '10',
  Nov: '11',
  Dec: '12',
}

/** “Dec 8, 2026” → “2026-12-08” */
function isoDate(created: string): string | null {
  const m = /^([A-Z][a-z]{2})\w*\s+(\d{1,2}),\s*(\d{4})/.exec(created.trim())
  if (!m || !MONTHS[m[1]]) return null
  return `${m[3]}-${MONTHS[m[1]]}-${m[2].padStart(2, '0')}`
}

export async function loadEnglishNews(symbol: string): Promise<NewsItem[]> {
  return cached(`en:news:${symbol}`, 5 * 60_000, async () => {
    const json = (await getJson(
      `https://www.nasdaq.com/api/news/topic/articlebysymbol?q=${encodeURIComponent(symbol.toLowerCase())}|stocks&offset=0&limit=30&fallback=true`,
    )) as { data?: { rows?: Record<string, unknown>[] } }
    const seen = new Set<string>()
    return (json.data?.rows ?? []).flatMap((row): NewsItem[] => {
      const title = typeof row.title === 'string' ? row.title.trim() : ''
      const path = typeof row.url === 'string' ? row.url : ''
      const date = typeof row.created === 'string' ? isoDate(row.created) : null
      if (!title || !path || !date || seen.has(title)) return []
      seen.add(title)
      return [
        {
          id: String(row.id ?? path),
          title,
          time: date,
          url: path.startsWith('http') ? path : `https://www.nasdaq.com${path}`,
          source: typeof row.publisher === 'string' ? row.publisher : undefined,
        },
      ]
    })
  })
}
