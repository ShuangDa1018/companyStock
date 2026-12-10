import { Chip, ProgressBar, Skeleton } from '@heroui/react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { RankItem, Ranking } from '../../shared/types'
import { Change } from '../components/ui/Change'
import { useDocumentTitle } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { formatMoney } from '../lib/format'
import { isEn, t } from '../lib/i18n'
import { sectorName } from '../lib/sectors'
import { FACTORS, verdictOf } from '../lib/score'

type FactorId = (typeof FACTORS)[number]['id']
type SortKey = 'score' | FactorId | 'marketCap' | 'change'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

function valueOf(item: RankItem, key: SortKey): number | null {
  if (key === 'score') return item.score
  if (key === 'marketCap') return item.marketCap
  if (key === 'change') return item.changePercent
  return item.factors[key]
}

/** 单项分数的颜色，和评分卡的进度条一致 */
function factorTone(score: number | null): string {
  if (score == null) return 'text-muted'
  if (score >= 66) return 'text-success'
  if (score < 45) return 'text-danger'
  return 'text-foreground'
}

/**
 * 美股长线排行榜：市值前 300 家按买入评分排序，可按板块筛选、按任一项排序。
 * 分数由后端每个交易日收盘后批量算好（backend/internal/market/ranking.go），规则和公司页评分卡相同。
 */
export default function RankingPage() {
  useDocumentTitle(t('ranking.title'))
  const navigate = useNavigate()
  const { data, error, loading } = useApi<Ranking>(api.ranking('us'), { refreshMs: 15_000 })
  const [sector, setSector] = useState<string | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'score', desc: true })

  const items = useMemo(() => data?.items ?? [], [data])

  const sectors = useMemo(() => {
    const count = new Map<string, number>()
    for (const item of items) count.set(item.sector, (count.get(item.sector) ?? 0) + 1)
    return [...count.entries()].sort((a, b) => b[1] - a[1])
  }, [items])

  const rows = useMemo(() => {
    const list = sector == null ? items : items.filter((item) => item.sector === sector)
    return [...list].sort((a, b) => {
      const left = valueOf(a, sort.key)
      const right = valueOf(b, sort.key)
      // 没有数据的永远排最后
      if (left == null || right == null) return left == null ? (right == null ? 0 : 1) : -1
      return sort.desc ? right - left : left - right
    })
  }, [items, sector, sort])

  const onSort = (key: SortKey) =>
    setSort((prev) => (prev.key === key ? { key, desc: !prev.desc } : { key, desc: true }))

  const building = data?.building

  return (
    <article>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl">{t('ranking.title')}</h1>
          <p className="m-0 mt-2 max-w-2xl text-sm text-muted">
            {t('ranking.intro', { pool: data?.pool || 300 })}{' '}
            <Link to="/method" className="text-link no-underline hover:underline">
              {t('company.scoreCard.howScoreWorks')}
            </Link>
          </p>
        </div>
        {data?.asOf ? (
          <p className="m-0 text-xs text-muted">
            {t('ranking.asOf', { date: data.asOf })}
            {data.failed ? ` · ${t('ranking.failed', { failed: data.failed })}` : ''}
          </p>
        ) : null}
      </header>

      {building ? (
        <div className="mt-4 max-w-md">
          <ProgressBar
            aria-label={t('ranking.building')}
            value={building.done}
            maxValue={Math.max(1, building.total)}
            size="sm"
          >
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>{items.length ? t('ranking.updating') : t('ranking.building')}</span>
              <span className="num">
                {building.done} / {building.total}
              </span>
            </div>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
        </div>
      ) : null}

      {loading && !data ? (
        <div className="mt-6 space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 rounded-md" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-6 text-sm text-muted">{error}</p>
      ) : !items.length ? (
        building ? null : <p className="mt-6 text-sm text-muted">{t('ranking.empty')}</p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label={t('ranking.sectors')}>
            <SectorChip on={sector == null} onPress={() => setSector(null)} label={t('ranking.allSectors')} count={items.length} />
            {sectors.map(([name, count]) => (
              <SectorChip
                key={name || 'other'}
                on={sector === name}
                onPress={() => setSector(sector === name ? null : name)}
                label={sectorName(name)}
                count={count}
              />
            ))}
          </div>

          <div className="panel mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-separator text-xs text-muted">
                  <th className="w-10 px-2.5 py-2.5 text-right font-normal">#</th>
                  <th className="px-2.5 py-2.5 text-left font-normal">{t('ranking.company')}</th>
                  <th className="hidden px-2.5 py-2.5 text-left font-normal lg:table-cell">{t('ranking.industry')}</th>
                  <SortHeader label={t('ranking.score')} id="score" sort={sort} onSort={onSort} align="left" />
                  {FACTORS.map((factor) => (
                    <SortHeader key={factor.id} label={factor.name} id={factor.id} sort={sort} onSort={onSort} hideBelow="md" />
                  ))}
                  <SortHeader label={t('ranking.marketCap')} id="marketCap" sort={sort} onSort={onSort} hideBelow="sm" />
                  <SortHeader label={t('ranking.change')} id="change" sort={sort} onSort={onSort} hideBelow="xl" />
                </tr>
              </thead>
              <tbody>
                {rows.map((item, index) => {
                  const verdict = item.score == null ? null : verdictOf(item.score)
                  const href = `/c/${encodeURIComponent(item.secid)}`
                  return (
                    <tr
                      key={item.secid}
                      onClick={() => navigate(href)}
                      className="cursor-pointer border-b border-separator transition-colors last:border-b-0 hover:bg-surface-secondary"
                    >
                      <td className="num px-2.5 py-2 text-right text-xs text-muted">{index + 1}</td>
                      <td className="max-w-56 px-2.5 py-2">
                        <Link
                          to={href}
                          onClick={(event) => event.stopPropagation()}
                          className="block truncate font-medium text-foreground no-underline hover:text-accent"
                          title={isEn() ? item.nameEn : item.name}
                        >
                          {isEn() ? item.nameEn || item.name : item.name}
                        </Link>
                        <span className="num text-xs text-muted">{item.code}</span>
                      </td>
                      <td className="hidden max-w-48 px-2.5 py-2 text-xs text-muted lg:table-cell">
                        <span className="block truncate" title={isEn() ? item.industry : item.industryZh || item.industry}>
                          {isEn() ? item.industry : item.industryZh || item.industry}
                        </span>
                        <span className="block truncate">{sectorName(item.sector)}</span>
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        {/* 分数定宽右对齐，结论标签长短不一也不影响分数对齐 */}
                        <span className="flex items-center gap-2">
                          <span className="num inline-block w-7 text-right text-base font-semibold">{item.score ?? '—'}</span>
                          {verdict ? (
                            <Chip size="sm" variant="soft" color={TONE[verdict.tone]}>
                              {verdict.label}
                            </Chip>
                          ) : null}
                        </span>
                      </td>
                      {FACTORS.map((factor) => (
                        <td
                          key={factor.id}
                          className={`num hidden px-2.5 py-2 text-right md:table-cell ${factorTone(item.factors[factor.id])}`}
                        >
                          {item.factors[factor.id] ?? '—'}
                        </td>
                      ))}
                      <td className="num hidden px-2.5 py-2 text-right whitespace-nowrap sm:table-cell">
                        {formatMoney(item.marketCap, null)}
                      </td>
                      <td className="hidden px-2.5 py-2 text-right xl:table-cell">
                        <Change value={item.changePercent} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="m-0 mt-3 text-xs text-muted">{t('ranking.disclaimer')}</p>
        </>
      )}
    </article>
  )
}

function SectorChip({ on, onPress, label, count }: { on: boolean; onPress: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPress}
      className={[
        'cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors',
        on ? 'border-accent bg-accent/12 text-foreground' : 'border-border bg-transparent text-muted hover:text-foreground',
      ].join(' ')}
    >
      {label}
      <span className="num ml-1.5 text-muted">{count}</span>
    </button>
  )
}

// 写成完整类名，Tailwind 才扫描得到
const HIDE_BELOW = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', xl: 'hidden xl:table-cell' } as const

function SortHeader({
  label,
  id,
  sort,
  onSort,
  hideBelow,
  align = 'right',
}: {
  label: string
  id: SortKey
  sort: { key: SortKey; desc: boolean }
  onSort: (key: SortKey) => void
  hideBelow?: 'sm' | 'md' | 'xl'
  align?: 'left' | 'right'
}) {
  const on = sort.key === id
  const hide = hideBelow ? HIDE_BELOW[hideBelow] : ''
  return (
    <th
      className={`px-2.5 py-2.5 font-normal whitespace-nowrap ${align === 'left' ? 'text-left' : 'text-right'} ${hide}`}
      aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(id)}
        className={`cursor-pointer border-0 bg-transparent p-0 text-xs hover:text-foreground ${on ? 'text-foreground' : 'text-muted'}`}
      >
        {label}
        <span className="ml-0.5 inline-block w-2">{on ? (sort.desc ? '↓' : '↑') : ''}</span>
      </button>
    </th>
  )
}
