export function time(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function pct(value: number | null | undefined, signed = false): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const n = value * 100
  return `${signed && n > 0 ? '+' : ''}${n.toFixed(1)}%`
}

export function ratio(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return value.toFixed(2)
}

export function money(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  if (abs >= 1e12) return `${(value / 1e12).toFixed(2)}万亿`
  if (abs >= 1e8) return `${(value / 1e8).toFixed(1)}亿`
  return value.toFixed(0)
}

const SECTORS: Record<string, string> = {
  Technology: '科技',
  Finance: '金融',
  'Health Care': '医疗健康',
  'Consumer Discretionary': '可选消费',
  'Consumer Staples': '必需消费',
  Industrials: '工业',
  Energy: '能源',
  Utilities: '公用事业',
  'Real Estate': '房地产',
  Telecommunications: '电信',
  'Basic Materials': '原材料',
  Miscellaneous: '其他',
}
export const sectorName = (key: string) => (key ? (SECTORS[key] ?? key) : '未分类')

export const MARKETS = { us: '美股', cn: 'A 股' } as const
export type Market = keyof typeof MARKETS

/** 前台站点地址（开发时是 Vite 5173，线上同域） */
export const siteUrl = (path: string) => (import.meta.env.DEV ? `http://127.0.0.1:5173${path}` : path)

/** 永久会员在后端存成 2099-12-31 */
export const isForever = (until: string | null | undefined) => Boolean(until && new Date(until).getUTCFullYear() >= 2099)

export function day(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}
