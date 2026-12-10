import { Term } from './Term'

export type Stat = { label: string; value: string; tone?: string }

/** TradingView “关键数据”式的指标网格；空值自动隐藏。 */
export function StatGrid({ items, columns = 'wide' }: { items: Stat[]; columns?: 'wide' | 'narrow' }) {
  const rows = items.filter((item) => item.value && item.value !== '—')
  if (!rows.length) return null
  const grid = columns === 'narrow' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
  return (
    <dl className={`m-0 mt-4 grid gap-x-6 ${grid}`}>
      {rows.map((item) => (
        <div key={item.label} className="border-b border-separator py-2.5">
          <dt className="text-xs text-muted">
            <Term label={item.label} />
          </dt>
          <dd className={`num m-0 mt-1 text-sm font-medium ${item.tone ?? 'text-foreground'}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
