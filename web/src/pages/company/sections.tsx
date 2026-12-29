import { Table } from '@heroui/react'
import { useState, type ReactNode } from 'react'
import type { BusinessMix, Company, Dividend, Forecast, SegmentGroup } from '../../../shared/types'
import { currencyName, formatMoney, formatPct, formatPrice } from '../../lib/format'
import { segmentName } from '../../lib/english'
import { isEn, t } from '../../lib/i18n'
import { ChartPanel } from './ChartPanel'
import { PeerSection } from './Peers'
import { ProductFacts } from './Products'
import { CompanyBrief, CompanyStrengths, useInsight } from './Profile'
import { RevenueBars } from './RevenueBars'
import type { ThemeAnalysis } from '../../lib/themeAnalysis'
import { CompanyChainMap } from '../sectors/AnalysisView'

/** 段落之外取到的数据：AI 产业链的一句话总结（有就替代公司简介） */
/** chain：已生成的 AI 产业链（self 是本公司名）。有它时“主营业务”用产业链图开头，按业务的营收条不再重复 */
export type SlotContext = { chain?: { analysis: ThemeAnalysis; self: string } }
type Slot = (company: Company, ctx: SlotContext) => { before?: ReactNode; after?: ReactNode }

/**
 * 每个段落在叙述文字前后要放的图表与指标。
 * 新增段落：在 narrative.ts 里加 section，再在这里挂上对应内容。
 */
export const SECTION_SLOTS: Record<string, Slot> = {
  business: (c, ctx) => ({
    before: ctx.chain ? <RivalChainMap company={c} chain={ctx.chain} /> : <CompanyBrief company={c} />,
    after: (
      <>
        <ProductFacts company={c} />
        {c.mix && !ctx.chain ? (
          <div className="mt-4">
            <MixView company={c} />
          </div>
        ) : null}
        <CompanyStrengths company={c} />
      </>
    ),
  }),

  price: (c) => ({
    before: <ChartPanel company={c} />,
    after: <DividendTable dividends={c.dividends ?? []} price={c.price} />,
  }),

  // 对手已经挂在产业链图的各业务上时不再单列。
  // 没有图的美股只能拿到“信息技术”这种大类板块，同行不是对手，也不列；A 股、港股的细分行业同行照旧放。
  peers: (c, ctx) =>
    ctx.chain?.analysis.chain.core.some((node) => node.rivals?.length) || (c.kind === 'US' && !ctx.chain) ? {} : { before: <PeerSection company={c} /> },

  // 地区分布统一放在这里；业务构成在主营业务（产业链图或按业务条形）
  profit: (c) => ({
    after: <RevenueBars annual={c.annual} currency={c.reportCurrency || c.currency} region={c.mix?.region} />,
  }),

  consensus: (c) =>
    c.forecast
      ? {
          before: <Ratings forecast={c.forecast} price={c.price} currency={c.currency} />,
          after: (
            <>
              <EpsTable forecast={c.forecast} />
              {c.forecast.source ? (
                <p className="m-0 mt-2 text-[11px] text-muted">
                  {t('company.sections.source')}
                  {c.forecast.source}
                  {t('company.sections.text')}
                </p>
              ) : null}
            </>
          ),
        }
      : {},
}

/** 主营业务开头的产业链图，带上直接对手的行情财务（对手挂在各业务节点上） */
function RivalChainMap({ company, chain }: { company: Company; chain: NonNullable<SlotContext['chain']> }) {
  const { data: insight } = useInsight(company)
  const peers = insight?.board?.code === 'rivals' ? insight.peers : undefined
  return <CompanyChainMap analysis={chain.analysis} self={chain.self} peers={peers} />
}

const RATING_ROWS = [
  { key: 'buy', label: () => t('company.sections.buy'), color: 'bg-up' },
  { key: 'overweight', label: () => t('company.sections.overweight'), color: 'bg-up/60' },
  { key: 'neutral', label: () => t('company.sections.hold'), color: 'bg-flat' },
  { key: 'reduce', label: () => t('company.sections.underweight'), color: 'bg-down/60' },
  { key: 'sell', label: () => t('company.sections.sell'), color: 'bg-down' },
] as const

/** 机构评级分布 + 目标价区间（TradingView “Analyst rating”）。 */
function Ratings({ forecast, price, currency }: { forecast: Forecast; price: number | null; currency: string }) {
  // 美股只有买入/持有/卖出三档，没有的档位不占格子
  const counts = RATING_ROWS.filter((row) => forecast[row.key] != null).map((row) => ({
    ...row,
    n: forecast[row.key] ?? 0,
  }))
  const total = counts.reduce((sum, row) => sum + row.n, 0)
  const low = forecast.targetLow
  const high = forecast.targetHigh
  const mid = forecast.targetMean ?? (low != null && high != null ? (low + high) / 2 : null)
  const upside = mid != null && price ? mid / price - 1 : null
  if (!total && mid == null) return null

  return (
    <div className="mb-4 grid gap-4 md:grid-cols-2">
      {total ? (
        <div className="rounded-lg bg-surface-secondary p-4">
          <p className="m-0 text-xs text-muted">{t('company.sections.analystRatingsFirms', { orgCount: forecast.orgCount ?? total })}</p>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-default">
            {counts.map((row) => (row.n ? <span key={row.key} className={row.color} style={{ width: `${(row.n / total) * 100}%` }} /> : null))}
          </div>
          <ul className="m-0 mt-3 grid list-none gap-1 p-0 text-center" style={{ gridTemplateColumns: `repeat(${counts.length}, minmax(0, 1fr))` }}>
            {counts.map((row) => (
              <li key={row.key}>
                <span className="num block text-sm font-medium">{row.n}</span>
                <span className="text-[11px] text-muted">{row.label()}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {mid != null ? (
        <div className="rounded-lg bg-surface-secondary p-4">
          <p className="m-0 text-xs text-muted">{t('company.sections.priceTargetRange')}</p>
          <p className="num m-0 mt-2 text-xl font-semibold">
            {formatPrice(low, currency)} – {formatPrice(high, currency)}
          </p>
          {upside != null ? (
            <p className="m-0 mt-1 text-sm text-muted">
              {forecast.targetMean != null ? t('company.sections.mean', { mid: formatPrice(mid, currency) }) : t('company.sections.midpoint')}
              {t('company.sections.vsPrice')} <span className={`num ${upside >= 0 ? 'text-up' : 'text-down'}`}>{formatPct(upside, true)}</span>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function EpsTable({ forecast }: { forecast: Forecast }) {
  if (!forecast.years.length) return null
  return (
    <Table className="mt-4 w-full">
      <Table.ScrollContainer>
        <Table.Content aria-label={t('company.sections.consensusEps')} className="w-full">
          <Table.Header>
            <Table.Column isRowHeader>{t('company.sections.year')}</Table.Column>
            <Table.Column>{t('company.sections.type')}</Table.Column>
            <Table.Column>{t('company.sections.eps')}</Table.Column>
          </Table.Header>
          <Table.Body>
            {forecast.years.map((item) => (
              <Table.Row key={item.year}>
                <Table.Cell className="num">{item.label ?? item.year}</Table.Cell>
                <Table.Cell>
                  {item.mark === 'A' ? t('company.sections.reported') : item.mark === 'E' ? t('company.sections.consensus') : item.mark || '—'}
                </Table.Cell>
                <Table.Cell className="num">{item.eps == null ? '—' : item.eps.toFixed(2)}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  )
}

function periodName(date: string): string {
  const tail: Record<string, string> = isEn()
    ? { '03-31': 'Q1', '06-30': 'H1', '09-30': '9M', '12-31': 'annual' }
    : { '03-31': '一季报', '06-30': '中报', '09-30': '三季报', '12-31': '年报' }
  return `${date.slice(0, 4)} ${tail[date.slice(5)] ?? date.slice(5)}`
}

/** 估值段：最近几次分红（A 股）。股息率只是一个数，这里补上“多久分一次、每次分多少、到没到账”。 */
function DividendTable({ dividends, price }: { dividends: Dividend[]; price: number | null }) {
  if (!dividends.length) return null
  // 近一年已除息的合计，用来和行情给的股息率互相印证
  const since = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10)
  const paid = dividends.filter((item) => item.exDate && item.exDate >= since)
  const total = paid.reduce((sum, item) => sum + item.perShare, 0)
  return (
    <div className="mt-4">
      <h3 className="m-0 mb-1 text-sm font-semibold">{t('company.sections.recentDividends')}</h3>
      {total > 0 && price ? (
        <p className="m-0 mb-2 text-xs text-muted">
          {t('company.sections.exDividendDatesPast', { length: paid.length })}
          <span className="num">¥{total.toFixed(2)}</span>
          {t('company.sections.perShareAbout')}
          <span className="num">{formatPct(total / price)}</span>
          {t('company.sections.currentPrice')}
        </p>
      ) : null}
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label={t('company.sections.recentDividends')} className="w-full">
            <Table.Header>
              <Table.Column isRowHeader>{t('company.sections.period')}</Table.Column>
              <Table.Column>{t('company.sections.cashShare')}</Table.Column>
              <Table.Column>{t('company.sections.exDate')}</Table.Column>
              <Table.Column>{t('company.sections.status')}</Table.Column>
            </Table.Header>
            <Table.Body>
              {dividends.map((item) => (
                <Table.Row key={`${item.period}-${item.exDate}`}>
                  <Table.Cell className="num">{periodName(item.period)}</Table.Cell>
                  <Table.Cell className="num">¥{item.perShare.toFixed(item.perShare >= 1 ? 2 : 3)}</Table.Cell>
                  <Table.Cell className="num">{item.exDate ?? '—'}</Table.Cell>
                  <Table.Cell>{item.progress || '—'}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  )
}

/**
 * 营收构成：所有市场统一成“按业务 / 按地区”两组条形 + 近几年结构。
 * 两边各标报告期，不连成流向图——地区常常只在年报披露，分部也可能含内部交易，连起来会误导。
 */
function MixView({ company }: { company: Company }) {
  const mix = company.mix as BusinessMix
  if (!mix.product) return null
  const noteText = mix.note ? (isEn() ? englishMixNote(mix) : mix.note) : null
  return (
    <>
      <SegmentBars title={t('company.sections.bySegment')} group={mix.product} mix={mix} internal={mix.internal} />
      {noteText ? (
        <p className="m-0 mt-3 rounded-lg border border-warning/40 bg-warning/8 px-3 py-2 text-xs leading-relaxed text-foreground/85">{noteText}</p>
      ) : null}
    </>
  )
}

const SEGMENT_PREVIEW = 8

/** 服务端的提示是中文句子，英文模式按同样的含义重写 */
function englishMixNote(mix: BusinessMix): string {
  if (mix.internal) {
    const extra = Math.round((mix.internal.gross / mix.internal.revenue - 1) * 100)
    return `Segment revenues add up to ${extra}% more than consolidated revenue. The difference is inter-segment sales (e.g. one segment supplying another), which are eliminated on consolidation. Segments below are shown as reported, with the elimination listed separately.`
  }
  return 'The listed segments cover only part of total revenue; the rest is not broken out.'
}

function SegmentBars({
  title,
  group,
  mix,
  internal = null,
}: {
  title: string
  group: SegmentGroup
  mix: BusinessMix
  /** 分部合计含内部交易时，列出抵销和合并营收 */
  internal?: BusinessMix['internal']
}) {
  const money = mix.currency ?? ''
  const [open, setOpen] = useState(false)
  // 产品系列现在列全了，默认先看前几项
  const shown = open ? group.items : group.items.slice(0, SEGMENT_PREVIEW)
  const hidden = group.items.length - shown.length
  const top = Math.max(...group.items.map((item) => item.ratio), 0.01)
  const hasMargin = group.items.some((item) => item.margin != null)
  const cell = 'border-t border-separator py-1.5'
  return (
    <section>
      <h3 className="m-0 mb-2 text-sm font-semibold">
        {title}
        {currencyName(money) ? (
          <span className="ml-2 text-xs font-normal text-muted">{t('company.revenueBars.unit', { unit: currencyName(money) })}</span>
        ) : null}
        {internal ? <span className="ml-2 text-xs font-normal text-muted">{t('company.sections.sharesConsolidatedRevenue').replace(/^ · /, '')}</span> : null}
      </h3>
      <div className="num grid items-center text-xs" style={{ gridTemplateColumns: `minmax(6rem,12rem) 1fr 3.5rem 5.5rem${hasMargin ? ' 5rem' : ''}` }}>
        {shown.map((item, index) => [
          <div key={`${index}-n`} className={`${cell} truncate font-sans ${item.sub ? 'pl-3 text-muted' : ''}`}>
            {item.sub ? `└ ${segmentName(item.name)}` : segmentName(item.name)}
          </div>,
          <div key={`${index}-b`} className={`${cell} flex h-full items-center px-3`}>
            <div className={`animate-grow-x h-1.5 rounded-full ${item.sub ? 'bg-accent/45' : 'bg-accent'}`} style={{ width: `${Math.max(2, (item.ratio / top) * 100)}%` }} />
          </div>,
          <div key={`${index}-r`} className={`${cell} text-right`}>
            {formatPct(item.ratio, false, item.ratio < 0.01 ? 1 : 0)}
          </div>,
          <div key={`${index}-v`} className={`${cell} text-right text-muted`}>
            {item.revenue != null ? formatMoney(item.revenue, null) : '—'}
          </div>,
          hasMargin ? (
            <div key={`${index}-m`} className={`${cell} text-right text-muted`}>
              {item.margin != null ? `${t('company.sections.gm')} ${formatPct(item.margin, false, 0)}` : ''}
            </div>
          ) : null,
        ])}
      </div>
      {hidden > 0 || open ? (
        <button
          type="button"
          className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-accent hover:underline"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t('company.sections.showLess') : t('company.sections.showMore', { hidden })}
        </button>
      ) : null}
      {internal ? (
        <div className="num mt-2 space-y-1 border-t border-separator pt-2 text-xs">
          <p className="m-0 flex justify-between text-muted">
            <span className="font-sans">{t('company.sections.interSegmentEliminations')}</span>
            <span>−{formatMoney(internal.gross - internal.revenue, money)}</span>
          </p>
          <p className="m-0 flex justify-between font-medium">
            <span className="font-sans">{t('company.sections.consolidatedRevenue')}</span>
            <span>{formatMoney(internal.revenue, money)}</span>
          </p>
        </div>
      ) : null}
    </section>
  )
}
