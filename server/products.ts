/**
 * A 股：同花顺 F10“经营分析”页里公司披露的两块结构化信息
 * - 主营介绍：主营业务、产品类型、产品名称
 * - 运营业务数据：产量、销量、产能、市占率等（公司在定期报告里披露的经营指标）
 * 只取页面上的原值，不做推算。
 */
import iconv from 'iconv-lite'
import type { ProductInfo, ProductMetric } from '../shared/types'
import { cached } from './lib/cache'

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

function text(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * 产品名称在页面上是一个个独立的元素，中间用前后带空白的“、”隔开；
 * 名称内部也可能有“、”（如“手机部件、组装及其他产品”），所以只按带空白的那种拆。
 */
function names(value: string | undefined): string[] {
  if (!value || /^-+$/.test(value.trim())) return []
  return [
    ...new Set(
      value
        .split(/\s+、\s*/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ]
}

/** 报告期截止日 + 口径 → “2026 前三季度”“2026-06 末”这类说法 */
function periodOf(date: string, tab: string): string {
  const year = date.slice(0, 4)
  const md = date.slice(5, 10)
  const month = Number(date.slice(5, 7))
  if (tab.includes('期末')) return `${year}-${date.slice(5, 7)} 末`
  if (tab.includes('当月')) return `${year} 年 ${month} 月`
  if (tab.includes('当季')) {
    const quarter: Record<string, string> = { '03-31': 'Q1', '06-30': 'Q2', '09-30': 'Q3', '12-31': 'Q4' }
    return `${year} ${quarter[md] ?? md}`
  }
  const span: Record<string, string> = { '03-31': '一季度', '06-30': '上半年', '09-30': '前三季度', '12-31': '全年' }
  return `${year} ${span[md] ?? `1–${month} 月`}`
}

/** 同一天同一指标有几种口径时，优先看累计（全年 / 年初至今），其次期末、当季、当月 */
const TAB_RANK = ['累计', '期末', '当季', '当月']
const tabRank = (tab: string) => {
  const index = TAB_RANK.findIndex((key) => tab.includes(key))
  return index < 0 ? TAB_RANK.length : index
}

/** “产能:实际产能:电池系统(GWh)” → 名称“实际产能 · 电池系统”，单位 GWh */
function splitName(raw: string): { name: string; unit: string } {
  // 源数据里有“((只、套))”“()”这类括号
  raw = raw
    .replace(/[(（]\s*[)）]/g, '')
    .replace(/[(（]{2}/g, '(')
    .replace(/[)）]{2}/g, ')')
  const unit = (/[(（]([^()（）]+)[)）]\s*$/.exec(raw)?.[1] ?? '').replace('、', '/')
  const body = raw.replace(/[(（][^()（）]+[)）]\s*$/, '').replace(/[“”"]/g, '')
  const parts = body.split(/[:：]/).filter(Boolean)
  // 第一段是大类（产能、产量……），第二段若以它开头就是重复说法
  const name = parts.length >= 2 && parts[1].includes(parts[0]) ? parts.slice(1) : parts
  return { name: name.join(' · '), unit: unit === '元' ? '元' : unit }
}

function formatValue(value: string, unit: string): string {
  const trimmed = value.replace(/\.00(?=[万亿]?$)/, '')
  if (unit === '%') return `${trimmed}%`
  return unit ? `${trimmed} ${unit}`.replace(/ 元$/, '元') : trimmed
}

function parseMetrics(html: string): ProductMetric[] {
  const start = html.indexOf('id="invest"')
  if (start < 0) return []
  const section = html.slice(start, html.indexOf('<!--', start + 50) > 0 ? html.indexOf('<!--', start + 50) : undefined)
  const tabs = [...section.matchAll(/class="operateTab"[^>]*>([^<]+)</g)].map((m) => m[1].trim())
  const tables = [...section.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map((m) => m[1])
  const best = new Map<string, ProductMetric & { date: string; tab: string }>()
  tables.forEach((table, index) => {
    const tab = tabs[index] ?? '累计值'
    const dates = [...(/<thead>([\s\S]*?)<\/thead>/.exec(table)?.[1] ?? '').matchAll(/<th[^>]*>([^<]*)<\/th>/g)]
      .map((m) => m[1].trim())
      .slice(1)
    for (const row of table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
      const cells = [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]))
      if (cells.length < 2) continue
      const at = cells.slice(1).findIndex((cell) => cell && cell !== '-' && cell !== '--')
      if (at < 0 || !dates[at]) continue
      const { name, unit } = splitName(cells[0])
      const date = dates[at]
      const prev = best.get(name)
      if (prev && (prev.date > date || (prev.date === date && tabRank(prev.tab) <= tabRank(tab)))) continue
      best.set(name, { name, value: formatValue(cells[at + 1], unit), period: periodOf(date, tab), date, tab })
    }
  })
  const all = [...best.values()]
  // 好几年前停更的指标不列
  const newest = all.reduce((max, item) => (item.date > max ? item.date : max), '')
  const cutoff = `${Number(newest.slice(0, 4)) - 1}${newest.slice(4)}`
  return (
    all
      .filter((item) => item.date >= cutoff)
      // “产量”和唯一的子项“产量 · 新能源汽车”数字相同时，上一级是重复行
      .filter(
        (item) =>
          !all.some(
            (other) =>
              other.name.startsWith(`${item.name} · `) && other.value === item.value && other.period === item.period,
          ),
      )
      .map(({ name, value, period }) => ({ name, value, period }))
  )
}

export async function loadProducts(code: string): Promise<ProductInfo | null> {
  return cached(`products:${code}`, 6 * 3_600_000, async () => {
    const url = `https://basic.10jqka.com.cn/${code}/operate.html`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Referer: 'https://basic.10jqka.com.cn/' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`同花顺返回 ${res.status}`)
    const html = iconv.decode(Buffer.from(await res.arrayBuffer()), 'gbk')
    const intro: Record<string, string> = {}
    const box = html.slice(html.indexOf('main_intro_list'), html.indexOf('</ul>', html.indexOf('main_intro_list')))
    for (const m of box.matchAll(/<span[^>]*>([^<]+)<\/span>\s*<p>([\s\S]*?)<\/p>/g)) {
      intro[m[1].replace(/[：:\s]/g, '')] = text(m[2])
    }
    const info: ProductInfo = {
      business: intro['主营业务'] && intro['主营业务'] !== '-' ? intro['主营业务'] : null,
      types: intro['产品类型'] && intro['产品类型'] !== '-' ? intro['产品类型'] : null,
      names: names(intro['产品名称']),
      metrics: parseMetrics(html),
      url,
    }
    return info.business || info.names.length || info.types || info.metrics.length ? info : null
  })
}
