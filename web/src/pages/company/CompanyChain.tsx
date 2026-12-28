import { Skeleton } from '@heroui/react'
import { Link } from 'react-router-dom'
import { t } from '../../lib/i18n'
import { registerStockNames } from '../../lib/stocks'
import type { ThemeAnalysis } from '../../lib/themeAnalysis'
import { Analysis } from '../sectors/AnalysisView'

/** /api/chain 的返回，见 backend/internal/market/chain_ai.go */
export type ChainResult = {
  status: 'ok' | 'pending' | 'login' | 'disabled' | 'failed'
  analysis?: Omit<ThemeAnalysis, 'updated'> & { names?: Record<string, string> }
  generated?: string
  basis?: string
}

/** 有内容可显示（不是“没配 AI”）时才在公司页放这一节 */
export const showChain = (data: ChainResult | undefined) => data != null && data.status !== 'disabled'

/**
 * 公司的 AI 产业链分析：格式和投资主题、行业分析相同（4 列产业链 + 逻辑、驱动、风险、跟踪指标）。
 * 后台第一次生成要一两分钟，期间显示占位并定时刷新（刷新由调用方的 useApi 负责）。
 */
export function CompanyChain({ data, name }: { data: ChainResult; name: string }) {
  if (data.status === 'ok' && data.analysis) {
    const { names, ...rest } = data.analysis
    if (names) registerStockNames(names)
    const basis = (data.basis ?? '')
      .split(' · ')
      .map((part) => (part === 'web' ? t('company.chain.web') : part))
      .filter(Boolean)
      .join(' · ')
    return (
      <div className="-mt-6">
        <Analysis analysis={{ ...rest, updated: data.generated ?? '' }} self={name} />
        {basis ? <p className="m-0 mt-4 text-xs text-muted">{t('company.chain.basis', { basis })}</p> : null}
      </div>
    )
  }
  if (data.status === 'pending') {
    return (
      <div>
        <p className="m-0 mb-3 text-sm text-muted">{t('company.chain.pending')}</p>
        <div className="grid grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-3 w-16 rounded" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (data.status === 'login') {
    return (
      <p className="m-0 text-sm text-muted">
        {t('company.chain.login')}{' '}
        <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="text-link no-underline hover:underline">
          {t('company.chain.loginLink')}
        </Link>
      </p>
    )
  }
  return <p className="m-0 text-sm text-muted">{t('company.chain.failed')}</p>
}
