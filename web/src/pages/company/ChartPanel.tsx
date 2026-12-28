import type { Bar, Company } from '../../../shared/types'
import { PriceChart } from '../../components/PriceChart'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { t } from '../../lib/i18n'

/** 走势图卡片：先用公司数据里的 1 年日线画出来，再后台拉全部历史替换，缩放拖动即可看更早。 */
export function ChartPanel({ company }: { company: Company }) {
  const full = useApi<{ bars: Bar[] }>(api.chart(company.secid, 'max'))
  const longer = full.data && full.data.bars.length > company.bars.length ? full.data.bars : null
  const bars = longer ?? company.bars

  if (!bars.length && !full.data && !full.error) {
    return <div className="h-[412px] animate-pulse rounded-lg bg-surface-secondary" aria-label={t('company.chartPanel.loadingChart')} />
  }
  return <PriceChart bars={bars} currency={company.currency} />
}
