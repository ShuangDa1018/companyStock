/**
 * 个股最新新闻：东方财富个股资讯列表（A 股 / 港股 / 美股通用，按 secid 查）。
 * 只取标题、时间、链接，不做摘要或解读。
 */
import type { NewsItem } from '../shared/types'
import { cached } from './lib/cache'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

type Raw = { Art_ShowTime?: string; Art_Code?: string; Art_Title?: string; Art_Url?: string }

export async function loadNews(secid: string): Promise<NewsItem[]> {
  return cached(`news:${secid}`, 5 * 60_000, async () => {
    const url =
      'https://np-listapi.eastmoney.com/comm/web/getListInfo?client=web&biz=web_voice&type=1&pageSize=40' +
      `&mTypeAndCode=${encodeURIComponent(secid)}&req_trace=${Date.now()}`
    const response = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`新闻源返回 ${response.status}`)
    const body = (await response.json()) as { data?: { list?: Raw[] } }
    const seen = new Set<string>()
    const items: NewsItem[] = []
    for (const row of body.data?.list ?? []) {
      const title = row.Art_Title?.trim()
      if (!title || !row.Art_Url || !row.Art_ShowTime) continue
      // 同一件事常被几家改个字重发，按去掉标点后的标题去重
      const key = title.replace(/[\s\p{P}\p{S}]/gu, '')
      if (seen.has(key)) continue
      seen.add(key)
      items.push({ id: row.Art_Code ?? row.Art_Url, title, time: row.Art_ShowTime, url: row.Art_Url })
    }
    return items
  })
}
