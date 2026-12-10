import { Tabs } from '@heroui/react'
import { useState } from 'react'
import type { Bar, Company } from '../../../shared/types'
import { PriceChart, RANGES, type ChartMode } from '../../components/PriceChart'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { t } from '../../lib/i18n'

const DEFAULT_RANGE = '1y'

/** 走势图卡片：区间 + 线/K 切换。1 年日线随公司数据一起返回，其他区间按需加载并缓存。 */
export function ChartPanel({ company }: { company: Company }) {
  const [range, setRange] = useState<string>(DEFAULT_RANGE)
  const [mode, setMode] = useState<ChartMode>('area')
  const extra = useApi<{ bars: Bar[] }>(range === DEFAULT_RANGE ? null : api.chart(company.secid, range))
  const bars = range === DEFAULT_RANGE ? company.bars : (extra.data?.bars ?? null)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs selectedKey={range} onSelectionChange={(key) => setRange(String(key))} variant="secondary">
          <Tabs.ListContainer>
            <Tabs.List aria-label={t('company.chartPanel.range')}>
              {RANGES.map((item) => (
                <Tabs.Tab key={item.id} id={item.id} className="num px-2.5 text-xs whitespace-nowrap">
                  {item.label()}
                  <Tabs.Indicator />
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
        <Tabs selectedKey={mode} onSelectionChange={(key) => setMode(key as ChartMode)}>
          <Tabs.ListContainer>
            <Tabs.List aria-label={t('company.chartPanel.chartType')}>
              <Tabs.Tab id="area" className="px-2.5 text-xs whitespace-nowrap">
                {t('company.chartPanel.area')}
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="candle" className="px-2.5 text-xs whitespace-nowrap">
                {t('company.chartPanel.candles')}
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
      </div>
      {bars ? (
        <PriceChart bars={bars} currency={company.currency} mode={mode} />
      ) : extra.error ? (
        <p className="m-0 py-16 text-center text-sm text-muted">{extra.error}</p>
      ) : (
        <div
          className="h-[364px] animate-pulse rounded-lg bg-surface-secondary"
          aria-label={t('company.chartPanel.loadingChart')}
        />
      )}
    </div>
  )
}
