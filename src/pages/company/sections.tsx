import { Button, Table } from '@heroui/react'
import { useState, type ReactNode } from 'react'
import type { Company, Forecast } from '../../../shared/types'
import { BusinessMap } from '../../components/BusinessMap'
import { StatGrid } from '../../components/ui/StatGrid'
import {
  currencyName,
  formatMoney,
  formatMultiple,
  formatPct,
  formatPrice,
  formatRatio,
  formatShares,
} from '../../lib/format'
import { forwardPe, priceSpan } from '../../lib/score'
import { ChartPanel } from './ChartPanel'
import { RevenueBars } from './RevenueBars'

type Slot = (company: Company) => { before?: ReactNode; after?: ReactNode }

/**
 * 每个段落在叙述文字前后要放的图表与指标。
 * 新增段落：在 narrative.ts 里加 section，再在这里挂上对应内容。
 */
export const SECTION_SLOTS: Record<string, Slot> = {
  business: (c) => ({ before: c.mix ? <BusinessMap mix={c.mix} companyName={c.name} /> : null }),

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
    return {
      after: (
        <StatGrid
          items={[
            { label: '市盈率', value: formatMultiple(c.pe) },
            { label: '另一口径市盈率', value: altPe },
            { label: forward ? `${forward.year} 预期市盈率` : '预期市盈率', value: formatMultiple(forward?.pe ?? null) },
            { label: '市净率', value: formatMultiple(c.pb) },
            { label: '每股收益', value: c.eps == null ? '—' : formatPrice(c.eps, money) },
            { label: '每股净资产', value: c.bps == null ? '—' : formatPrice(c.bps, money) },
            { label: '股息率', value: formatPct(c.dividendYield) },
          ]}
        />
      ),
    }
  },

  profit: (c) => {
    const money = c.reportCurrency || c.currency
    const tone = (v: number | null) => (v == null ? undefined : v > 0 ? 'text-up' : v < 0 ? 'text-down' : undefined)
    return {
      after: (
        <>
          <StatGrid
            items={[
              { label: '报告', value: c.reportName ?? '—' },
              { label: '营收', value: formatMoney(c.revenue, money) },
              { label: '归母净利润', value: formatMoney(c.profit, money) },
              { label: '营收同比', value: formatPct(c.revenueGrowth, true), tone: tone(c.revenueGrowth) },
              { label: '利润同比', value: formatPct(c.profitGrowth, true), tone: tone(c.profitGrowth) },
              { label: '毛利率', value: formatPct(c.grossMargin) },
              { label: '净利率', value: formatPct(c.netMargin) },
              { label: '净资产收益率', value: formatPct(c.roe) },
              { label: '总资产收益率', value: formatPct(c.roa) },
              { label: '报表币种', value: currencyName(money) || '—' },
            ]}
          />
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
          after: <EpsTable forecast={c.forecast} />,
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
  const counts = RATING_ROWS.map((row) => ({ ...row, n: forecast[row.key] ?? 0 }))
  const total = counts.reduce((sum, row) => sum + row.n, 0)
  const low = forecast.targetLow
  const high = forecast.targetHigh
  const mid = low != null && high != null ? (low + high) / 2 : null
  const upside = mid != null && price ? mid / price - 1 : null
  if (!total && mid == null) return null

  return (
    <div className="mb-4 grid gap-4 md:grid-cols-2">
      {total ? (
        <div className="rounded-lg bg-surface-secondary p-4">
          <p className="m-0 text-xs text-muted">
            机构评级 · {forecast.orgCount ?? total} 家
          </p>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-default">
            {counts.map((row) =>
              row.n ? <span key={row.key} className={row.color} style={{ width: `${(row.n / total) * 100}%` }} /> : null,
            )}
          </div>
          <ul className="m-0 mt-3 grid list-none grid-cols-5 gap-1 p-0 text-center">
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
              中值相对现价{' '}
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
                <Table.Cell className="num">{item.year}</Table.Cell>
                <Table.Cell>{item.mark === 'A' ? '已披露' : item.mark === 'E' ? '一致预期' : item.mark || '—'}</Table.Cell>
                <Table.Cell className="num">{item.eps == null ? '—' : item.eps.toFixed(2)}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  )
}

/** 长段落默认折叠。 */
export function Paragraph({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 360
  return (
    <div className="my-2 max-w-[72ch]">
      <p className={`m-0 text-sm leading-relaxed text-foreground/90 ${long && !open ? 'line-clamp-5' : ''}`}>{text}</p>
      {long ? (
        <Button size="sm" variant="ghost" className="mt-1 h-7 px-2 text-link" onPress={() => setOpen((value) => !value)}>
          {open ? '收起' : '展开全文'}
        </Button>
      ) : null}
    </div>
  )
}
