import { Table } from '@heroui/react'
import { useState, type ReactNode } from 'react'
import type { BusinessMix, Company, Dividend, Forecast, SegmentGroup } from '../../../shared/types'
import { BusinessMap } from '../../components/BusinessMap'
import { StatGrid } from '../../components/ui/StatGrid'
import {
  currencyName,
  formatMoney,
  formatMultiple,
  formatPct,
  formatPeople,
  formatPrice,
  formatRatio,
  formatShares,
  formatYoY,
} from '../../lib/format'
import { forwardPe, priceSpan } from '../../lib/score'
import { ChartPanel } from './ChartPanel'
import { Paragraph } from './Paragraph'
import { PeerCompare, PeerPeBars, PeerSection } from './Peers'
import { ProductFacts } from './Products'
import { briefOf, CompanyBrief, CompanyStrengths, useInsight } from './Profile'
import { RevenueBars } from './RevenueBars'

type Slot = (company: Company) => { before?: ReactNode; after?: ReactNode }

/**
 * 每个段落在叙述文字前后要放的图表与指标。
 * 新增段落：在 narrative.ts 里加 section，再在这里挂上对应内容。
 */
export const SECTION_SLOTS: Record<string, Slot> = {
  business: (c) => ({
    before: (
      <>
        <CompanyFacts company={c} />
        <CompanyBrief company={c} />
      </>
    ),
    after: (
      <>
        <ProductFacts company={c} />
        {c.mix ? (
          <div className="mt-4">
            <h3 className="m-0 mb-2 text-sm font-semibold">钱从哪来</h3>
            <MixView company={c} />
          </div>
        ) : null}
        <CompanyStrengths company={c} />
        <CompanyIntro company={c} />
      </>
    ),
  }),

  peers: (c) => ({ before: <PeerSection company={c} /> }),

  price: (c) => {
    const span = priceSpan(c)
    return {
      before: <ChartPanel company={c} />,
      after: (
        <StatGrid
          items={[
            { label: '今开', value: formatPrice(c.open, c.currency) },
            { label: '最高', value: formatPrice(c.high, c.currency) },
            { label: '最低', value: formatPrice(c.low, c.currency) },
            { label: '昨收', value: formatPrice(c.prevClose, c.currency) },
            { label: '成交额', value: formatMoney(c.amount, c.currency) },
            { label: '成交量', value: formatShares(c.volume) },
            { label: '换手率', value: formatPct(c.turnover) },
            { label: '200 日均线', value: formatPrice(span?.ma200 ?? null, c.currency) },
          ]}
        />
      ),
    }
  },

  valuation: (c) => {
    const forward = forwardPe(c)
    const money = c.reportCurrency || c.currency
    const altPe =
      c.peDynamic != null && c.pe != null && Math.abs(c.peDynamic - c.pe) >= 0.3 ? formatMultiple(c.peDynamic) : '—'
    const period = c.reportName && c.periodMonths != null && c.periodMonths < 12 ? `（${c.reportName}累计）` : ''
    return {
      after: (
        <>
          <PeerPeBars company={c} />
          <StatGrid
            items={[
              { label: '市盈率（滚动）', value: formatMultiple(c.pe) },
              { label: '市盈率（动态）', value: altPe },
              {
                label: forward ? `${forward.year} 预期市盈率` : '预期市盈率',
                value: formatMultiple(forward?.pe ?? null),
              },
              { label: '市净率', value: formatMultiple(c.pb) },
              { label: `每股收益${period}`, value: c.eps == null ? '—' : formatPrice(c.eps, money) },
              { label: '每股净资产', value: c.bps == null ? '—' : formatPrice(c.bps, money) },
              { label: '股息率', value: formatPct(c.dividendYield) },
            ]}
          />
          {altPe !== '—' ? (
            <p className="m-0 mt-2 text-[11px] text-muted">
              滚动市盈率用最近四个季度的利润；动态市盈率把最新季报的累计利润按月份放大成全年，季节性强的公司两者会差得多。
            </p>
          ) : null}
          <DividendTable dividends={c.dividends ?? []} price={c.price} />
        </>
      ),
    }
  },

  profit: (c) => {
    const money = c.reportCurrency || c.currency
    const annualized = c.periodMonths != null && c.periodMonths < 12
    const tone = (v: number | null) => (v == null ? undefined : v > 0 ? 'text-up' : v < 0 ? 'text-down' : undefined)
    return {
      after: (
        <>
          <StatGrid
            items={[
              { label: '报告', value: c.reportName ?? '—' },
              { label: '营收', value: formatMoney(c.revenue, money) },
              { label: '归母净利润', value: formatMoney(c.profit, money) },
              { label: '营收同比', value: formatYoY(c.revenueGrowth), tone: tone(c.revenueGrowth) },
              { label: '利润同比', value: formatYoY(c.profitGrowth), tone: tone(c.profitGrowth) },
              { label: '毛利率', value: formatPct(c.grossMargin) },
              { label: '净利率', value: formatPct(c.netMargin) },
              { label: annualized ? '净资产收益率（年化）' : '净资产收益率', value: formatPct(c.roe) },
              { label: annualized ? '总资产收益率（年化）' : '总资产收益率', value: formatPct(c.roa) },
              { label: '报表币种', value: currencyName(money) || '—' },
            ]}
          />
          <PeerCompare company={c} />
          <RevenueBars annual={c.annual} currency={money} />
        </>
      ),
    }
  },

  health: (c) => {
    const money = c.reportCurrency || c.currency
    return {
      after: (
        <StatGrid
          items={[
            { label: '资产负债率', value: formatPct(c.debtAsset) },
            { label: '流动比率', value: formatRatio(c.currentRatio) },
            { label: '速动比率', value: formatRatio(c.quickRatio) },
            { label: '经营现金流', value: formatMoney(c.operatingCashflow, money) },
            { label: '期末现金', value: formatMoney(c.cash, money) },
          ]}
        />
      ),
    }
  },

  consensus: (c) =>
    c.forecast
      ? {
          before: <Ratings forecast={c.forecast} price={c.price} currency={c.currency} />,
          after: (
            <>
              <EpsTable forecast={c.forecast} />
              {c.forecast.source ? (
                <p className="m-0 mt-2 text-[11px] text-muted">来源：{c.forecast.source}。</p>
              ) : null}
            </>
          ),
        }
      : {},
}

const RATING_ROWS = [
  { key: 'buy', label: '买入', color: 'bg-up' },
  { key: 'overweight', label: '增持', color: 'bg-up/60' },
  { key: 'neutral', label: '中性', color: 'bg-flat' },
  { key: 'reduce', label: '减持', color: 'bg-down/60' },
  { key: 'sell', label: '卖出', color: 'bg-down' },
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
          <p className="m-0 text-xs text-muted">机构评级 · {forecast.orgCount ?? total} 家</p>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-default">
            {counts.map((row) =>
              row.n ? (
                <span key={row.key} className={row.color} style={{ width: `${(row.n / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <ul
            className="m-0 mt-3 grid list-none gap-1 p-0 text-center"
            style={{ gridTemplateColumns: `repeat(${counts.length}, minmax(0, 1fr))` }}
          >
            {counts.map((row) => (
              <li key={row.key}>
                <span className="num block text-sm font-medium">{row.n}</span>
                <span className="text-[11px] text-muted">{row.label}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {mid != null ? (
        <div className="rounded-lg bg-surface-secondary p-4">
          <p className="m-0 text-xs text-muted">目标价区间</p>
          <p className="num m-0 mt-2 text-xl font-semibold">
            {formatPrice(low, currency)} – {formatPrice(high, currency)}
          </p>
          {upside != null ? (
            <p className="m-0 mt-1 text-sm text-muted">
              {forecast.targetMean != null ? `均值 ${formatPrice(mid, currency)}，` : '中值'}相对现价{' '}
              <span className={`num ${upside >= 0 ? 'text-up' : 'text-down'}`}>{formatPct(upside, true)}</span>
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
        <Table.Content aria-label="一致预期每股收益" className="w-full">
          <Table.Header>
            <Table.Column isRowHeader>年份</Table.Column>
            <Table.Column>口径</Table.Column>
            <Table.Column>每股收益</Table.Column>
          </Table.Header>
          <Table.Body>
            {forecast.years.map((item) => (
              <Table.Row key={item.year}>
                <Table.Cell className="num">{item.label ?? item.year}</Table.Cell>
                <Table.Cell>
                  {item.mark === 'A' ? '已披露' : item.mark === 'E' ? '一致预期' : item.mark || '—'}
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

/** 生意段末尾：公司基本信息 + 简介原文（经营范围是工商登记的套话，不再展示）。 */
/** 生意段第一块：公司基本信息（代码和交易所顶部已有，不重复）。 */
function CompanyFacts({ company }: { company: Company }) {
  return (
    <div className="mb-4">
      <h3 className="m-0 text-sm font-semibold">基本信息</h3>
      <StatGrid
        items={[
          { label: '全称', value: company.fullName && company.fullName !== company.name ? company.fullName : '—' },
          { label: '成立', value: company.founded ?? '—' },
          { label: '员工', value: company.employees ? formatPeople(company.employees) : '—' },
          { label: '董事长', value: company.chairman ?? '—' },
          { label: '所在地', value: company.region ?? '—' },
        ]}
      />
    </div>
  )
}

/** 生意段末尾：简介原文。港美股的简介已经拆进了“一句话看懂”，这里不再重复。 */
function CompanyIntro({ company }: { company: Company }) {
  const { data: insight } = useInsight(company)
  if (!company.profile || briefOf(company, insight).fromProfile) return null
  return (
    <div className="mt-5">
      <h3 className="m-0 text-sm font-semibold">公司简介</h3>
      <Paragraph text={company.profile} />
    </div>
  )
}

function periodName(date: string): string {
  const tail: Record<string, string> = { '03-31': '一季报', '06-30': '中报', '09-30': '三季报', '12-31': '年报' }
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
      <h3 className="m-0 mb-1 text-sm font-semibold">最近的分红</h3>
      {total > 0 && price ? (
        <p className="m-0 mb-2 text-xs text-muted">
          近一年已除息 {paid.length} 次，合计每股 <span className="num">¥{total.toFixed(2)}</span>，按现价约{' '}
          <span className="num">{formatPct(total / price)}</span>。
        </p>
      ) : null}
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label="最近的分红" className="w-full">
            <Table.Header>
              <Table.Column isRowHeader>报告期</Table.Column>
              <Table.Column>每股派现</Table.Column>
              <Table.Column>除息日</Table.Column>
              <Table.Column>进度</Table.Column>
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
  const { product, region } = mix
  const note = mix.note ? (
    <p className="m-0 mt-3 rounded-lg border border-warning/40 bg-warning/8 px-3 py-2 text-xs leading-relaxed text-foreground/85">
      {mix.note}
    </p>
  ) : null
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        {product ? <SegmentBars title="按业务" group={product} mix={mix} /> : null}
        {region ? (
          <SegmentBars
            title="按地区"
            group={region}
            mix={mix}
            hint={product && region.date !== product.date ? '地区只在年报披露' : undefined}
          />
        ) : null}
      </div>
      {note}
      {mix.history.length ? (
        <div className="mt-5">
          <BusinessMap mix={{ ...mix, product: null, region: null }} companyName={company.name} />
        </div>
      ) : null}
    </>
  )
}

const SEGMENT_PREVIEW = 8

function SegmentBars({
  title,
  group,
  mix,
  hint,
}: {
  title: string
  group: SegmentGroup
  mix: BusinessMix
  hint?: string
}) {
  const money = mix.currency ?? ''
  // 只有产品一侧会带内部交易（地区合计就是合并营收）
  const internal = title === '按业务' ? mix.internal : null
  const [open, setOpen] = useState(false)
  // 产品系列现在列全了，默认先看前几项
  const shown = open ? group.items : group.items.slice(0, SEGMENT_PREVIEW)
  const hidden = group.items.length - shown.length
  return (
    <section>
      <p className="m-0 mb-2 text-xs text-muted">
        <span className="font-medium text-foreground">{title}</span> · {group.period}
        {hint ? ` · ${hint}` : ''}
        {internal ? ' · 占比按合并营收算' : ''}
      </p>
      <ul className="m-0 list-none space-y-2.5 p-0">
        {shown.map((item, index) => (
          <li key={`${index}-${item.name}`} className={item.sub ? 'pl-4' : undefined}>
            <div className={`flex items-baseline justify-between gap-3 ${item.sub ? 'text-xs text-muted' : 'text-sm'}`}>
              <span className="truncate">{item.sub ? `└ ${item.name}` : item.name}</span>
              <span className="num shrink-0 text-xs text-muted">
                {item.revenue != null ? `${formatMoney(item.revenue, money)} · ` : ''}
                <span className="text-foreground">{formatPct(item.ratio, false, item.ratio < 0.01 ? 1 : 0)}</span>
                {item.margin != null ? ` · 毛利 ${formatPct(item.margin, false, 0)}` : ''}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-surface-secondary">
              <div
                className={`h-1.5 rounded-full ${item.sub ? 'bg-accent/45' : 'bg-accent'}`}
                style={{ width: `${Math.max(1.5, Math.min(1, item.ratio) * 100)}%` }}
              />
            </div>
          </li>
        ))}
        {hidden > 0 || open ? (
          <li>
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 text-xs text-accent hover:underline"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? '收起' : `展开其余 ${hidden} 项`}
            </button>
          </li>
        ) : null}
        {internal ? (
          <>
            <li className="flex items-baseline justify-between gap-3 border-t border-separator pt-2 text-sm text-muted">
              <span>分部间抵消</span>
              <span className="num text-xs">−{formatMoney(internal.gross - internal.revenue, money)}</span>
            </li>
            <li className="flex items-baseline justify-between gap-3 text-sm font-medium">
              <span>合并营收</span>
              <span className="num text-xs">{formatMoney(internal.revenue, money)}</span>
            </li>
          </>
        ) : null}
      </ul>
    </section>
  )
}
