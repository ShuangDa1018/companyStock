import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { IndustryDimId, IndustryGroup, IndustrySector } from '../../../shared/types'
import { Change } from '../../components/ui/Change'
import { useDocumentTitle } from '../../hooks/misc'
import { formatMultiple, formatPct, formatYoY } from '../../lib/format'
import { t } from '../../lib/i18n'
import { DIMS, marketSummary, scoreTone, sectorSlug, subName } from '../../lib/industry'
import { useMarket } from '../../lib/market'
import { sectorName } from '../../lib/sectors'
import { Building, LoadingRows, ScoreBar, ScoreNum, useIndustries, VerdictChip } from './parts'

type SortKey = 'score' | IndustryDimId | 'ret6m' | 'pe' | 'revenueGrowth' | 'roe' | 'capShare'

function sortValue(g: IndustryGroup, key: SortKey): number | null {
  if (key === 'score') return g.score
  if (key === 'capShare') return g.capShare
  if (key === 'ret6m' || key === 'pe' || key === 'revenueGrowth' || key === 'roe') return g.stats[key] ?? null
  return g.dims[key]
}

/** 维度格子的底色深浅：分数离 50 越远越深 */
function cellStyle(score: number | null): React.CSSProperties | undefined {
  if (score == null) return undefined
  const strength = Math.min(1, Math.abs(score - 50) / 35)
  const color = score >= 50 ? 'var(--success)' : 'var(--danger)'
  return { background: `color-mix(in oklab, ${color} ${Math.round(strength * 28)}%, transparent)` }
}

/**
 * 行业分析总览：每个板块一张评分卡（总分 + 六个维度），下面是维度对照矩阵和细分行业强弱榜。
 * 数据和排行榜同源（市值前 300 家），每个交易日收盘后更新。
 */
export default function IndustryHome() {
  const market = useMarket()
  const marketName = t(`ranking.market.${market}`)
  const title = t('industry.titleOf', { market: marketName })
  useDocumentTitle(title)
  const { data, error, loading } = useIndustries(market)
  const sectors = useMemo(() => data?.sectors ?? [], [data])
  const summary = data && sectors.length ? marketSummary(data) : null

  return (
    <article>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="m-0 mt-2 max-w-3xl text-sm text-muted">
            {t('industry.intro', { pool: data?.pool || 300, market: marketName })}{' '}
            <a href="#industry-method" className="text-link no-underline hover:underline">
              {t('industry.howItWorks')}
            </a>
          </p>
        </div>
        {data?.asOf ? (
          <p className="m-0 text-xs text-muted">{t(market === 'cn' ? 'ranking.asOfCn' : 'ranking.asOf', { date: data.asOf })}</p>
        ) : null}
      </header>

      <Building building={data?.building} hasData={sectors.length > 0} />

      {loading && !data ? (
        <LoadingRows />
      ) : error ? (
        <p className="mt-6 text-sm text-muted">{error}</p>
      ) : !sectors.length ? (
        data?.building ? null : <p className="mt-6 text-sm text-muted">{t('industry.empty')}</p>
      ) : (
        <>
          {summary ? <p className="m-0 mt-5 max-w-3xl text-[15px] leading-relaxed">{summary}</p> : null}
          <MarketStrip overall={data!.overall} />

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sectors.map((sector) => (
              <SectorCard key={sector.key || '_'} sector={sector} ranked={sectors.filter((s) => s.rank > 0).length} />
            ))}
          </div>

          <h2 className="m-0 mt-10 text-lg font-semibold tracking-tight">{t('industry.matrixTitle')}</h2>
          <p className="m-0 mt-1 text-sm text-muted">{t('industry.matrixHint')}</p>
          <Matrix sectors={sectors} overall={data!.overall} />

          <SubLeaders sectors={sectors} />

          <Method />
          <p className="m-0 mt-6 text-xs text-muted">{t('industry.disclaimer')}</p>
        </>
      )}
    </article>
  )
}

function MarketStrip({ overall }: { overall: IndustryGroup }) {
  const s = overall.stats
  const items = [
    { label: t('industry.stat.peAggregate'), value: formatMultiple(s.peAggregate ?? null) },
    { label: t('industry.stat.revenueGrowth'), value: formatYoY(s.revenueGrowth ?? null) },
    { label: t('industry.stat.netMargin'), value: formatPct(s.netMargin ?? null) },
    { label: t('industry.stat.ret6m'), value: formatPct(s.ret6m ?? null, true) },
    { label: t('industry.stat.aboveMA200'), value: formatPct(s.aboveMA200 ?? null) },
    { label: t('industry.stat.upside'), value: formatPct(s.upside ?? null, true) },
  ]
  return (
    <div className="panel mt-4 grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
      <p className="col-span-full m-0 text-xs text-muted">{t('industry.marketStrip', { count: overall.count })}</p>
      {items.map((item) => (
        <div key={item.label}>
          <div className="text-xs text-muted">{item.label}</div>
          <div className="num mt-0.5 text-base font-semibold">{item.value}</div>
        </div>
      ))}
    </div>
  )
}

function SectorCard({ sector, ranked }: { sector: IndustrySector; ranked: number }) {
  const s = sector.stats
  return (
    <Link
      to={`/industry/${sectorSlug(sector.key)}`}
      className="panel group block p-4 text-foreground no-underline transition-colors hover:border-accent/60"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="num text-xs text-muted">{sector.rank ? `#${sector.rank}/${ranked}` : '—'}</span>
            <h3 className="m-0 truncate text-base font-semibold group-hover:text-accent">{sectorName(sector.key)}</h3>
          </div>
          <p className="m-0 mt-1 text-xs text-muted">
            {t('industry.cardMeta', { count: sector.count, share: formatPct(sector.capShare) })}
            {sector.thin ? ` · ${t('industry.thin')}` : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ScoreNum score={sector.score} className="text-3xl leading-none font-semibold" />
          <VerdictChip score={sector.score} />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
        {DIMS.map((dim) => (
          <div key={dim.id} className="text-xs">
            <div className="flex justify-between text-muted">
              <span>{dim.name}</span>
              <ScoreNum score={sector.dims[dim.id]} />
            </div>
            <ScoreBar score={sector.dims[dim.id]} className="mt-1 h-1" />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-separator pt-3 text-xs text-muted">
        <span>
          {t('industry.short.ret6m')} <span className="num text-foreground">{formatPct(s.ret6m ?? null, true)}</span>
        </span>
        <span>
          {t('industry.short.revenueGrowth')} <span className="num text-foreground">{formatYoY(s.revenueGrowth ?? null)}</span>
        </span>
        <span>
          {t('industry.short.pe')} <span className="num text-foreground">{formatMultiple(s.pe ?? null)}</span>
        </span>
        <span className="ml-auto">
          <Change value={sector.changePercent} />
        </span>
      </div>
    </Link>
  )
}

function Matrix({ sectors, overall }: { sectors: IndustrySector[]; overall: IndustryGroup }) {
  const navigate = useNavigate()
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'score', desc: true })
  const rows = useMemo(
    () =>
      [...sectors].sort((a, b) => {
        const l = sortValue(a, sort.key)
        const r = sortValue(b, sort.key)
        if (l == null || r == null) return l == null ? (r == null ? 0 : 1) : -1
        return sort.desc ? r - l : l - r
      }),
    [sectors, sort],
  )
  const onSort = (key: SortKey) => setSort((prev) => (prev.key === key ? { key, desc: !prev.desc } : { key, desc: true }))
  const head = (key: SortKey, label: string, extra = '') => (
    <th className={`px-2 py-2.5 text-right font-normal whitespace-nowrap ${extra}`}>
      <button
        type="button"
        onClick={() => onSort(key)}
        className={`cursor-pointer border-0 bg-transparent p-0 text-xs hover:text-foreground ${sort.key === key ? 'text-foreground' : 'text-muted'}`}
      >
        {label}
        <span className="ml-0.5 inline-block w-2">{sort.key === key ? (sort.desc ? '↓' : '↑') : ''}</span>
      </button>
    </th>
  )
  return (
    <div className="panel mt-3 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-separator text-xs text-muted">
            <th className="px-2.5 py-2.5 text-left font-normal">{t('industry.sector')}</th>
            {head('score', t('industry.score'))}
            {DIMS.map((dim) => head(dim.id, dim.name))}
            {head('ret6m', t('industry.short.ret6m'), 'hidden md:table-cell')}
            {head('revenueGrowth', t('industry.short.revenueGrowth'), 'hidden md:table-cell')}
            {head('pe', t('industry.short.pe'), 'hidden lg:table-cell')}
            {head('roe', t('industry.short.roe'), 'hidden lg:table-cell')}
            {head('capShare', t('industry.short.capShare'), 'hidden xl:table-cell')}
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr
              key={g.key || '_'}
              onClick={() => navigate(`/industry/${sectorSlug(g.key)}`)}
              className="cursor-pointer border-b border-separator transition-colors last:border-b-0 hover:bg-surface-secondary"
            >
              <td className="px-2.5 py-2 whitespace-nowrap">
                <span className="font-medium">{sectorName(g.key)}</span>
                <span className="num ml-1.5 text-xs text-muted">{g.count}</span>
              </td>
              <td className="px-2 py-2 text-right">
                <ScoreNum score={g.score} className="font-semibold" />
              </td>
              {DIMS.map((dim) => (
                <td key={dim.id} className="px-2 py-2 text-right" style={cellStyle(g.dims[dim.id])}>
                  <ScoreNum score={g.dims[dim.id]} />
                </td>
              ))}
              <td className="hidden px-2 py-2 text-right md:table-cell">
                <Change value={g.stats.ret6m ?? null} />
              </td>
              <td className="num hidden px-2 py-2 text-right md:table-cell">{formatYoY(g.stats.revenueGrowth ?? null)}</td>
              <td className="num hidden px-2 py-2 text-right lg:table-cell">{formatMultiple(g.stats.pe ?? null)}</td>
              <td className="num hidden px-2 py-2 text-right lg:table-cell">{formatPct(g.stats.roe ?? null)}</td>
              <td className="num hidden px-2 py-2 text-right xl:table-cell">{formatPct(g.capShare)}</td>
            </tr>
          ))}
          <tr className="bg-surface-secondary/60 text-muted">
            <td className="px-2.5 py-2 text-xs">{t('industry.wholeMarket')}</td>
            <td className="px-2 py-2 text-right">
              <ScoreNum score={overall.score} />
            </td>
            {DIMS.map((dim) => (
              <td key={dim.id} className="num px-2 py-2 text-right">
                {overall.dims[dim.id] ?? '—'}
              </td>
            ))}
            <td className="hidden px-2 py-2 text-right md:table-cell">
              <Change value={overall.stats.ret6m ?? null} />
            </td>
            <td className="num hidden px-2 py-2 text-right md:table-cell">{formatYoY(overall.stats.revenueGrowth ?? null)}</td>
            <td className="num hidden px-2 py-2 text-right lg:table-cell">{formatMultiple(overall.stats.pe ?? null)}</td>
            <td className="num hidden px-2 py-2 text-right lg:table-cell">{formatPct(overall.stats.roe ?? null)}</td>
            <td className="num hidden px-2 py-2 text-right xl:table-cell">100%</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

/** 全市场细分行业（样本 ≥3 家）的最强、最弱各几名 */
function SubLeaders({ sectors }: { sectors: IndustrySector[] }) {
  const subs = sectors
    .flatMap((sector) => sector.subs.map((sub) => ({ sub, sector: sector.key })))
    .filter(({ sub }) => sub.rank > 0)
    .sort((a, b) => a.sub.rank - b.sub.rank)
  if (subs.length < 6) return null
  const n = Math.min(8, Math.floor(subs.length / 2))
  const lists = [
    { title: t('industry.subTop'), items: subs.slice(0, n) },
    { title: t('industry.subBottom'), items: subs.slice(-n).reverse() },
  ]
  return (
    <>
      <h2 className="m-0 mt-10 text-lg font-semibold tracking-tight">{t('industry.subTitle')}</h2>
      <p className="m-0 mt-1 text-sm text-muted">{t('industry.subHint', { count: subs.length })}</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {lists.map((list) => (
          <section key={list.title} className="panel p-4">
            <h3 className="m-0 mb-2 text-sm font-semibold">{list.title}</h3>
            <ol className="m-0 list-none space-y-2 p-0">
              {list.items.map(({ sub, sector }) => (
                <li key={`${sector}/${sub.key}`}>
                  <Link to={`/industry/${sectorSlug(sector)}#sub-${encodeURIComponent(sub.key)}`} className="block text-foreground no-underline hover:text-accent">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="num w-6 text-right text-xs text-muted">{sub.rank}</span>
                      <span className="min-w-0 flex-1 truncate">
                        {subName(sub)}
                        <span className="ml-1.5 text-xs text-muted">
                          {sectorName(sector)} · {sub.count}
                        </span>
                      </span>
                      <span className="hidden w-24 sm:block">
                        <ScoreBar score={sub.score} />
                      </span>
                      <span className={`num w-7 text-right font-semibold ${scoreTone(sub.score)}`}>{sub.score}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  )
}

function Method() {
  return (
    <section id="industry-method" className="panel mt-10 scroll-mt-20 p-4 sm:p-5">
      <h2 className="m-0 text-lg font-semibold tracking-tight">{t('industry.methodTitle')}</h2>
      <p className="m-0 mt-2 text-sm text-muted">{t('industry.methodIntro')}</p>
      <ul className="m-0 mt-3 space-y-2 pl-5 text-sm">
        {DIMS.map((dim) => (
          <li key={dim.id}>
            <span className="font-medium">
              {dim.name} <span className="num text-muted">{Math.round(dim.weight * 100)}%</span>
            </span>
            <span className="text-muted"> — {dim.how}</span>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-3 text-sm text-muted">{t('industry.methodScale')}</p>
      <p className="m-0 mt-2 text-xs text-muted">{t('industry.methodThin')}</p>
    </section>
  )
}
