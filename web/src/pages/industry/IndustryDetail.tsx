import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import type { IndustryCompany, IndustryGroup, IndustryReport, IndustrySector, RankMetrics } from '../../../shared/types'
import { Change } from '../../components/ui/Change'
import { Panel } from '../../components/ui/Panel'
import { useDocumentTitle } from '../../hooks/misc'
import { formatMoney, formatMultiple, formatPct, formatYoY } from '../../lib/format'
import { isEn, t } from '../../lib/i18n'
import {
  analyzeSector,
  concentrationLabel,
  dimDetail,
  dimRank,
  DIMS,
  scoreTone,
  sectorFromSlug,
  STAT_GROUP_TITLES,
  STAT_ROWS,
  subName,
} from '../../lib/industry'
import { useAuth } from '../../lib/auth'
import { useMarket } from '../../lib/market'
import { unlockLink } from '../../lib/membership'
import { sectorName } from '../../lib/sectors'
import { Building, companyName, LoadingRows, ScoreBar, ScoreNum, useIndustries, VerdictChip } from './parts'
import { NEW_TAB, openCompany } from '../../lib/openCompany'
import { GiftNote } from '../../components/GiftNote'

/**
 * 板块详情：综合结论 → 六维评分（含全市场对照和板块间名次）→ 关键指标对照 → 竞争格局 → 细分行业 → 成分股。
 */
export default function IndustryDetail() {
  const { sector: slug = '' } = useParams()
  const key = sectorFromSlug(decodeURIComponent(slug))
  const market = useMarket()
  const { data, error, loading } = useIndustries(market)
  const sector = data?.sectors.find((s) => s.key === key)
  const name = sectorName(key)
  useDocumentTitle(t('industry.detailTitle', { name }))

  return (
    <article>
      <Link to="/industry" className="text-sm text-muted no-underline hover:text-foreground">
        ← {t('industry.titleOf', { market: t(`ranking.market.${market}`) })}
      </Link>
      <Building building={data?.building} hasData={Boolean(data?.sectors.length)} />
      {loading && !data ? (
        <LoadingRows count={3} />
      ) : error ? (
        <p className="mt-6 text-sm text-muted">{error}</p>
      ) : !data || !sector ? (
        <p className="mt-6 text-sm text-muted">{data?.sectors.length ? t('industry.notFound', { name }) : t('industry.empty')}</p>
      ) : (
        <SectorView sector={sector} report={data} />
      )}
    </article>
  )
}

function SectorView({ sector, report }: { sector: IndustrySector; report: IndustryReport }) {
  const overall = report.overall
  const name = sectorName(sector.key)
  const companies = useMemo(() => report.companies.filter((c) => c.sector === sector.key), [report, sector.key])
  const names = useMemo(() => new Map(report.companies.map((c) => [c.secid, companyName(c)])), [report])
  const analysis = useMemo(() => analyzeSector(sector, report, names), [sector, report, names])
  const ranked = report.sectors.filter((s) => s.rank > 0).length

  // 从总览的细分行业榜点进来时滚到对应行
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'center' })
  }, [hash])

  return (
    <>
      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-2xl font-semibold tracking-tight sm:text-3xl">{name}</h1>
          <p className="m-0 mt-2 text-sm text-muted">
            {t('industry.headerMeta', {
              count: sector.count,
              cap: formatMoney(sector.marketCap, null),
              share: formatPct(sector.capShare),
            })}
            {' · '}
            {t('industry.today')} <Change value={sector.changePercent} />
            {report.asOf ? ` · ${t(report.market === 'cn' ? 'ranking.asOfCn' : 'ranking.asOf', { date: report.asOf })}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-muted">{sector.rank ? t('industry.rankOf', { rank: sector.rank, of: ranked }) : t('industry.thin')}</div>
            <div className="mt-1">
              <VerdictChip score={sector.score} />
            </div>
          </div>
          <ScoreNum score={sector.score} className="text-5xl leading-none font-semibold" />
        </div>
      </header>

      <div className="mt-6 space-y-4">
        <Panel index="01" title={t('industry.panel.conclusion')}>
          <p className="m-0 text-[15px] leading-relaxed">{analysis.summary}</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Bullets title={t('industry.strengths')} items={analysis.strengths} tone="text-success" empty={t('industry.noStrengths')} />
            <Bullets title={t('industry.risks')} items={analysis.risks} tone="text-danger" empty={t('industry.noRisks')} />
            <Bullets title={t('industry.notes')} items={analysis.notes} tone="text-accent" empty={t('industry.noNotes')} />
          </div>
        </Panel>

        <Panel index="02" title={t('industry.panel.dims')} aside={<span className="text-xs text-muted">{t('industry.markerHint')}</span>}>
          <div className="divide-y divide-separator">
            {DIMS.map((dim) => {
              const score = sector.dims[dim.id]
              const r = dimRank(report.sectors, sector, dim.id)
              return (
                <div key={dim.id} className="grid gap-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[13rem_1fr]">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium">
                        {dim.name} <span className="num text-xs text-muted">{Math.round(dim.weight * 100)}%</span>
                      </span>
                      <ScoreNum score={score} className="text-xl font-semibold" />
                    </div>
                    <ScoreBar score={score} marker={overall.dims[dim.id]} className="mt-1.5 h-2" />
                    <div className="mt-1 flex justify-between text-xs text-muted">
                      <span>{t('industry.marketValue', { score: overall.dims[dim.id] ?? '—' })}</span>
                      <span>{r ? t('industry.rankOf', { rank: r.rank, of: r.of }) : ''}</span>
                    </div>
                  </div>
                  <div className="text-sm">
                    <p className="m-0">{dimDetail(dim.id, sector, overall)}</p>
                    <p className="m-0 mt-1 text-xs text-muted">{dim.how}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        <Panel index="03" title={t('industry.panel.stats')} aside={<span className="text-xs text-muted">{t('industry.statsHint')}</span>}>
          <StatTable sector={sector} overall={overall} />
        </Panel>

        <Panel index="04" title={t('industry.panel.structure')}>
          <Structure sector={sector} companies={companies} />
        </Panel>

        <Panel index="05" title={t('industry.panel.subs')} aside={<span className="text-xs text-muted">{t('industry.subsHint')}</span>}>
          <SubTable subs={sector.subs} />
        </Panel>

        <Panel index="06" title={t('industry.panel.companies')}>
          <CompanyTable companies={companies} locked={Boolean(report.locked)} market={report.market} />
        </Panel>
      </div>
      <p className="m-0 mt-6 text-xs text-muted">{t('industry.disclaimer')}</p>
    </>
  )
}

function Bullets({ title, items, tone, empty }: { title: string; items: string[]; tone: string; empty: string }) {
  return (
    <section>
      <h3 className={`m-0 mb-2 text-sm font-semibold ${tone}`}>{title}</h3>
      {items.length ? (
        <ul className="m-0 space-y-2 pl-4 text-sm leading-relaxed">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{empty}</p>
      )}
    </section>
  )
}

function StatTable({ sector, overall }: { sector: IndustryGroup; overall: IndustryGroup }) {
  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
      {STAT_ROWS.map((rows, i) => (
        <table key={STAT_GROUP_TITLES[i]} className="w-full border-collapse self-start text-sm">
          <thead>
            <tr className="border-b border-separator text-xs text-muted">
              <th className="py-1.5 text-left font-medium text-foreground">{t(STAT_GROUP_TITLES[i])}</th>
              <th className="py-1.5 text-right font-normal">{t('industry.thisSector')}</th>
              <th className="py-1.5 text-right font-normal">{t('industry.wholeMarket')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const mine = sector.stats[row.key] ?? null
              const base = overall.stats[row.key] ?? null
              let tone = ''
              if (row.better !== 0 && mine != null && base != null && Math.abs(mine - base) > Math.abs(base) * 0.05) {
                tone = (mine - base) * row.better > 0 ? 'text-success' : 'text-danger'
              }
              return (
                <tr key={row.key} className="border-b border-separator/60 last:border-b-0">
                  <td className="py-1.5 text-muted">{t(row.label)}</td>
                  <td className={`num py-1.5 text-right ${tone}`}>{row.fmt(mine)}</td>
                  <td className="num py-1.5 text-right text-muted">{row.fmt(base)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ))}
    </div>
  )
}

function Structure({ sector, companies }: { sector: IndustryGroup; companies: IndustryCompany[] }) {
  const top = [...companies].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0)).slice(0, 10)
  const total = sector.marketCap || 1
  const hhi = sector.stats.hhi
  return (
    <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
      <dl className="m-0 space-y-3 text-sm">
        <div>
          <dt className="text-xs text-muted">{t('industry.top3Share')}</dt>
          <dd className="num m-0 mt-0.5 text-xl font-semibold">{formatPct(sector.stats.top3Share ?? null)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t('industry.hhi')}</dt>
          <dd className="num m-0 mt-0.5 text-xl font-semibold">{hhi == null ? '—' : Math.round(hhi * 10000)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t('industry.concentration')}</dt>
          <dd className="m-0 mt-0.5 font-medium">{concentrationLabel(sector.stats.top3Share)}</dd>
        </div>
        <p className="m-0 text-xs text-muted">{t('industry.structureHint')}</p>
      </dl>
      <ol className="m-0 list-none space-y-1.5 p-0">
        {top.map((c) => {
          const share = (c.marketCap ?? 0) / total
          return (
            <li key={c.secid} className="grid grid-cols-[8rem_1fr_3.5rem] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_3.5rem]">
              <Link to={`/c/${encodeURIComponent(c.secid)}`} {...NEW_TAB} className="truncate text-foreground no-underline hover:text-accent">
                {companyName(c)}
              </Link>
              <span className="block h-2.5 overflow-hidden rounded-full bg-default">
                <span className="animate-grow-x block h-full rounded-full bg-accent/70" style={{ width: `${Math.max(1, share * 100)}%` }} />
              </span>
              <span className="num text-right text-xs text-muted">{formatPct(share)}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function SubTable({ subs }: { subs: IndustryGroup[] }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-separator text-xs text-muted">
            <th className="px-1.5 py-2 text-left font-normal">{t('industry.subIndustry')}</th>
            <th className="px-1.5 py-2 text-right font-normal">{t('industry.score')}</th>
            {DIMS.map((dim) => (
              <th key={dim.id} className="hidden px-1.5 py-2 text-right font-normal whitespace-nowrap md:table-cell">
                {dim.name}
              </th>
            ))}
            <th className="hidden px-1.5 py-2 text-right font-normal sm:table-cell">{t('industry.short.revenueGrowth')}</th>
            <th className="hidden px-1.5 py-2 text-right font-normal sm:table-cell">{t('industry.short.ret6m')}</th>
            <th className="px-1.5 py-2 text-right font-normal">{t('industry.short.capShareSector')}</th>
          </tr>
        </thead>
        <tbody>
          {subs.map((sub) => (
            <tr key={sub.key} id={`sub-${sub.key}`} className="scroll-mt-24 border-b border-separator last:border-b-0">
              <td className="max-w-56 px-1.5 py-2">
                <span className="block truncate font-medium">{subName(sub)}</span>
                <span className="text-xs text-muted">
                  {t('industry.companiesCount', { count: sub.count })}
                  {sub.rank ? ` · ${t('industry.subRank', { rank: sub.rank })}` : ` · ${t('industry.thin')}`}
                </span>
              </td>
              <td className="px-1.5 py-2 text-right">
                <ScoreNum score={sub.score} className={`font-semibold ${sub.thin ? 'opacity-60' : ''}`} />
              </td>
              {DIMS.map((dim) => (
                <td key={dim.id} className="hidden px-1.5 py-2 text-right md:table-cell">
                  <ScoreNum score={sub.dims[dim.id]} />
                </td>
              ))}
              <td className="num hidden px-1.5 py-2 text-right sm:table-cell">{formatYoY(sub.stats.revenueGrowth ?? null)}</td>
              <td className="hidden px-1.5 py-2 text-right sm:table-cell">
                <Change value={sub.stats.ret6m ?? null} />
              </td>
              <td className="num px-1.5 py-2 text-right text-muted">{formatPct(sub.marketCap / Math.max(1, subs.reduce((a, s) => a + s.marketCap, 0)))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type CompanySort = 'score' | 'marketCap' | keyof Pick<RankMetrics, 'pe' | 'revenueGrowth' | 'netMargin' | 'roe' | 'ret6m' | 'upside'>

function companyValue(c: IndustryCompany, key: CompanySort): number | null {
  if (key === 'score') return c.score
  if (key === 'marketCap') return c.marketCap
  const v = c.metrics?.[key] ?? null
  // 亏损的市盈率排在最后
  if (key === 'pe' && v != null && v <= 0) return null
  return v
}

function CompanyTable({ companies, locked, market }: { companies: IndustryCompany[]; locked: boolean; market: string }) {
  const unlock = unlockLink(useAuth().user, window.location.pathname)
  const [sort, setSort] = useState<{ key: CompanySort; desc: boolean }>({ key: locked ? 'marketCap' : 'score', desc: true })
  useEffect(() => {
    setSort({ key: locked ? 'marketCap' : 'score', desc: true })
  }, [locked])
  const rows = useMemo(
    () =>
      [...companies].sort((a, b) => {
        const l = companyValue(a, sort.key)
        const r = companyValue(b, sort.key)
        if (l == null || r == null) return l == null ? (r == null ? 0 : 1) : -1
        return sort.desc ? r - l : l - r
      }),
    [companies, sort],
  )
  const cols: { key: CompanySort; label: string; fmt: (c: IndustryCompany) => React.ReactNode; hide?: string }[] = [
    { key: 'marketCap', label: t(market === 'cn' ? 'ranking.marketCapCn' : 'ranking.marketCap'), fmt: (c) => formatMoney(c.marketCap, null) },
    { key: 'pe', label: t('industry.short.pe'), fmt: (c) => formatMultiple(c.metrics?.pe ?? null), hide: 'hidden sm:table-cell' },
    { key: 'revenueGrowth', label: t('industry.short.revenueGrowth'), fmt: (c) => formatYoY(c.metrics?.revenueGrowth ?? null), hide: 'hidden md:table-cell' },
    { key: 'netMargin', label: t('industry.stat.netMargin'), fmt: (c) => formatPct(c.metrics?.netMargin ?? null), hide: 'hidden lg:table-cell' },
    { key: 'roe', label: t('industry.short.roe'), fmt: (c) => formatPct(c.metrics?.roe ?? null), hide: 'hidden lg:table-cell' },
    { key: 'ret6m', label: t('industry.short.ret6m'), fmt: (c) => <Change value={c.metrics?.ret6m ?? null} />, hide: 'hidden md:table-cell' },
    { key: 'upside', label: t('industry.short.upside'), fmt: (c) => formatPct(c.metrics?.upside ?? null, true), hide: 'hidden xl:table-cell' },
  ]
  const head = (key: CompanySort, label: string, extra = '') => (
    <th key={key} className={`px-1.5 py-2 text-right font-normal whitespace-nowrap ${extra}`}>
      <button
        type="button"
        disabled={locked && key === 'score'}
        onClick={() => setSort((prev) => (prev.key === key ? { key, desc: !prev.desc } : { key, desc: true }))}
        className={`cursor-pointer border-0 bg-transparent p-0 text-xs hover:text-foreground disabled:cursor-default ${sort.key === key ? 'text-foreground' : 'text-muted'}`}
      >
        {label}
        <span className="ml-0.5 inline-block w-2">{sort.key === key ? (sort.desc ? '↓' : '↑') : ''}</span>
      </button>
    </th>
  )
  return (
    <>
      {locked ? (
        <p className="m-0 mb-3 rounded-lg bg-accent/10 px-3 py-2 text-sm">
          {t('industry.lockedHint')}{' '}
          <Link to={unlock.to} className={`no-underline hover:underline ${unlock.to === '/account' ? 'font-medium text-warning' : 'text-link'}`}>
            {unlock.label}
          </Link>
          <GiftNote text={unlock.gift} className="ml-2 align-middle" />
        </p>
      ) : null}
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-separator text-xs text-muted">
              <th className="px-1.5 py-2 text-left font-normal">{t('ranking.company')}</th>
              {head('score', t('ranking.score'))}
              {cols.map((col) => head(col.key, col.label, col.hide))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const href = `/c/${encodeURIComponent(c.secid)}`
              return (
                <tr
                  key={c.secid}
                  onClick={() => openCompany(href)}
                  className="cursor-pointer border-b border-separator transition-colors last:border-b-0 hover:bg-surface-secondary"
                >
                  <td className="max-w-56 px-1.5 py-2">
                    <Link
                      to={href} {...NEW_TAB}
                      onClick={(e) => e.stopPropagation()}
                      className="block truncate font-medium text-foreground no-underline hover:text-accent"
                    >
                      {companyName(c)}
                    </Link>
                    <span className="text-xs text-muted">
                      <span className="num">{c.code}</span> · {isEn() ? c.industry : c.industryZh || c.industry}
                    </span>
                  </td>
                  <td className="px-1.5 py-2 text-right whitespace-nowrap">
                    {locked ? (
                      <span className="num inline-block font-semibold text-muted blur-[5px] select-none" title={t('industry.lockedHint')} aria-label={t('industry.lockedHint')}>
                        88
                      </span>
                    ) : (
                      <span className={`num font-semibold ${scoreTone(c.score)}`}>{c.score ?? '—'}</span>
                    )}
                  </td>
                  {cols.map((col) => (
                    <td key={col.key} className={`num px-1.5 py-2 text-right whitespace-nowrap ${col.hide ?? ''}`}>
                      {col.fmt(c)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
