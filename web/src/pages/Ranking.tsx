import { Chip, ProgressBar, Skeleton } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { RankItem, Ranking } from '../../shared/types'
import { Change } from '../components/ui/Change'
import { useDocumentTitle } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatMoney } from '../lib/format'
import { canSeeScores, unlockLink } from '../lib/membership'
import { useMarket } from '../lib/market'
import { isEn, t } from '../lib/i18n'
import { sectorName } from '../lib/sectors'
import { FACTORS, verdictOf } from '../lib/score'
import { NEW_TAB, openCompany } from '../lib/openCompany'
import { GiftNote } from '../components/GiftNote'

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
 * 长线排行榜（美股 / A 股，由顶栏的市场选择决定）：市值前 500 家按买入评分排序，可按板块筛选、按任一项排序。
 * 分数由后端每个交易日收盘后批量算好（backend/internal/market/ranking.go），规则和公司页评分卡相同。
 */
export default function RankingPage() {
  const market = useMarket()
  const title = t('ranking.titleOf', { market: t(`ranking.market.${market}`) })
  useDocumentTitle(title)
  const auth = useAuth()
  // 不是会员时后端只给最后几名（data.locked）。路径带上账号和会员状态，登录 / 退出 / 开通后不会命中另一种状态的缓存
  const path = auth.loading ? null : `${api.ranking(market)}${auth.user ? `&u=${auth.user.id}&m=${canSeeScores(auth.user) ? 1 : 0}` : ''}`
  const { data, error, loading } = useApi<Ranking>(path, { refreshMs: 15_000 })
  const locked = Boolean(data?.locked)
  // 登录但不是会员：前几名锁住，其余照常（可排序、筛选）
  const lockedTop = data?.lockedTop ?? 0
  const [sector, setSector] = useState<string | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'score', desc: true })

  // 切换市场：板块筛选清空，排序回到总分
  // 顶栏换市场：板块筛选清空，排序回到总分
  useEffect(() => {
    setSector(null)
    setSort({ key: 'score', desc: true })
  }, [market])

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

  // 预览只有最后几名，按名次固定显示，不排序
  const onSort = (key: SortKey) => {
    if (locked) return
    setSort((prev) => (prev.key === key ? { key, desc: !prev.desc } : { key, desc: true }))
  }

  const building = data?.building

  return (
    <article>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="m-0 mt-2 max-w-2xl text-sm text-muted">
            {t('ranking.intro', { pool: data?.pool || 500, market: t(`ranking.market.${market}`) })}{' '}
            <Link to="/method" className="text-link no-underline hover:underline">
              {t('company.scoreCard.howScoreWorks')}
            </Link>
          </p>
        </div>
        {data?.asOf ? (
          <p className="m-0 text-xs text-muted">
            {t(market === 'cn' ? 'ranking.asOfCn' : 'ranking.asOf', { date: data.asOf })}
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

      {(loading || auth.loading) && !data ? (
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
          {/* 预览只有几家，板块筛选没有意义 */}
          <div className={`mt-5 flex-wrap gap-1.5 ${locked ? 'hidden' : 'flex'}`} role="group" aria-label={t('ranking.sectors')}>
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
                  <SortHeader label={t(market === 'cn' ? 'ranking.marketCapCn' : 'ranking.marketCap')} id="marketCap" sort={sort} onSort={onSort} hideBelow="sm" />
                  <SortHeader label={t('ranking.change')} id="change" sort={sort} onSort={onSort} hideBelow="xl" />
                </tr>
              </thead>
              <tbody>
                {locked && items.length ? (
                  <LockedRows
                    title={t('ranking.unlockTitle', { hidden: (data?.total ?? 0) - items.length })}
                    hint={t('ranking.unlockHint')}
                    divider={t('ranking.previewDivider', { from: items[0].rank, to: items[items.length - 1].rank })}
                    minRem={24}
                  />
                ) : lockedTop ? (
                  <LockedRows
                    title={t('ranking.unlockTop', { count: lockedTop })}
                    hint={t('ranking.unlockTopHint')}
                    divider={t('ranking.loggedInDivider', { from: lockedTop + 1, to: data?.total ?? 0 })}
                    minRem={16}
                  />
                ) : null}
                {rows.map((item, index) => {
                  const verdict = item.score == null ? null : verdictOf(item.score)
                  const href = `/c/${encodeURIComponent(item.secid)}`
                  return (
                    <tr
                      key={item.secid}
                      onClick={() => openCompany(href)}
                      className="cursor-pointer border-b border-separator transition-colors last:border-b-0 hover:bg-surface-secondary"
                    >
                      <td className="num px-2.5 py-2 text-right text-xs text-muted">{locked || lockedTop ? item.rank : index + 1}</td>
                      <td className="max-w-56 px-2.5 py-2">
                        <Link
                          to={href} {...NEW_TAB}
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

// 表格总列数（含按屏宽隐藏的列），占位行横跨整张表
const COLUMN_COUNT = 6 + FACTORS.length

// 占位行里色块的宽度，固定写死：每次渲染一样，也不含任何真实数据
const GHOST_ROWS = [
  [62, 70, 48],
  [48, 66, 56],
  [70, 58, 44],
  [54, 72, 52],
  [44, 62, 60],
  [66, 54, 46],
  [52, 68, 50],
  [60, 50, 58],
]

/**
 * 未登录的预览：排在表格最上面，用模糊的占位行代表被锁住的前几名，上面浮一张解锁卡片；
 * 下面一条分隔，接着是后端给的最后几名真实数据。
 */
function LockedRows({ title, hint, divider, minRem }: { title: string; hint: string; divider: string; minRem: number }) {
  const unlock = unlockLink(useAuth().user, '/rank')
  return (
    <>
      <tr className="border-b border-separator">
        <td colSpan={COLUMN_COUNT} className="p-0">
          {/* 高度由解锁卡片撑开（至少 minRem），占位行铺在后面、多出的部分裁掉，卡片不会被截断 */}
          <div className="relative grid overflow-hidden" style={{ minHeight: `${minRem}rem` }}>
            {/* 占位行：纯装饰 */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 blur-[4px] select-none">
              {GHOST_ROWS.map(([name, industry, bar], i) => (
                <div key={i} className="flex h-12 items-center gap-4 border-b border-separator px-2.5 last:border-b-0">
                  <span className="num w-7 text-right text-xs text-muted">{i + 1}</span>
                  <span className="flex w-40 flex-col gap-1.5">
                    <span className="animate-grow-x h-2.5 rounded bg-foreground/25" style={{ width: `${name}%` }} />
                    <span className="h-2 w-10 rounded bg-foreground/12" />
                  </span>
                  <span className="hidden w-36 lg:block">
                    <span className="animate-grow-x block h-2 rounded bg-foreground/12" style={{ width: `${industry}%` }} />
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num w-7 text-right text-base font-semibold text-success">{90 - i * 2}</span>
                    <span className="h-5 w-12 rounded-full bg-success/25" />
                  </span>
                  <span className="ml-auto hidden gap-5 md:flex">
                    {FACTORS.map((factor) => (
                      <span key={factor.id} className="h-2.5 w-6 rounded bg-success/30" />
                    ))}
                  </span>
                  <span className="animate-grow-x hidden h-2.5 rounded bg-foreground/15 sm:block" style={{ width: `${bar}px` }} />
                </div>
              ))}
            </div>

            {/* 渐隐遮罩 + 解锁卡片 */}
            {/* 窄屏时表格比屏幕宽，卡片靠左、宽度不超过屏幕，免得被裁掉 */}
            <div className="relative grid place-items-center bg-gradient-to-b from-background/30 via-background/70 to-background/95 px-4 py-8 max-sm:justify-items-start">
              <div className="w-[min(28rem,calc(100vw-4rem))] rounded-2xl border border-border bg-[var(--overlay)] p-6 text-center shadow-xl">
                <span className={`mx-auto grid size-11 place-items-center rounded-full ${unlock.to === '/account' ? 'bg-warning/15 text-warning' : 'bg-accent/15 text-accent'}`} aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                </span>
                <p className="m-0 mt-3 text-lg font-semibold">{title}</p>
                <p className="m-0 mt-1.5 text-sm text-muted">{hint}</p>
                <Link to={unlock.to} className={`${unlock.className} mt-6 min-w-44 px-7 py-2.5 text-sm`}>
                  {unlock.label}
                  <span className="btn-glow-arrow" aria-hidden>
                    →
                  </span>
                </Link>
                {unlock.gift ? (
                  <div className="mt-3">
                    <GiftNote text={unlock.gift} />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </td>
      </tr>
      <tr className="border-b border-separator bg-surface-secondary/60">
        <td colSpan={COLUMN_COUNT} className="px-2.5 py-1.5 text-center text-xs text-muted">
          {divider}
        </td>
      </tr>
    </>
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
