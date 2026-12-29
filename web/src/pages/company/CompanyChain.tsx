import { Skeleton } from '@heroui/react'
import { Link } from 'react-router-dom'
import { t } from '../../lib/i18n'
import { registerStockNames } from '../../lib/stocks'
import type { ThemeAnalysis } from '../../lib/themeAnalysis'
import { BullBear } from '../sectors/AnalysisView'

/** /api/chain 的返回，见 backend/internal/market/chain_ai.go */
export type ChainResult = {
  status: 'ok' | 'pending' | 'login' | 'disabled' | 'failed'
  analysis?: Omit<ThemeAnalysis, 'updated'> & { names?: Record<string, string> }
  generated?: string
  basis?: string
  /** 生成用的模型，如 claude-opus-5-5、gemini-2.5-flash */
  model?: string
}

/** 有内容可显示（不是“没配 AI”）时才在公司页放这一节 */
export const showChain = (data: ChainResult | undefined) => data != null && data.status !== 'disabled'

/** 生成好了的分析；股票名先登记，产业链图里的代码才显示成名字 */
export function readyAnalysis(data: ChainResult | undefined) {
  if (data?.status !== 'ok' || !data.analysis) return undefined
  const { names, ...rest } = data.analysis
  if (names) registerStockNames(names)
  return { ...rest, updated: data.generated ?? '' }
}

/**
 * 公司页“看多与看空”一节。产业链图本身在“生意”开头（CompanyChainMap）。
 * 后台第一次生成要一两分钟，期间这一节显示占位并定时刷新（刷新由调用方的 useApi 负责）。
 */
export function CompanyChain({ data }: { data: ChainResult }) {
  const analysis = readyAnalysis(data)
  if (analysis) {
    const basis = (data.basis ?? '')
      .split(' · ')
      .map((part) => (part === 'web' ? t('company.chain.web') : part))
      .filter(Boolean)
      .concat(data.model?.startsWith('gemini') ? [t('company.chain.byGemini')] : [])
      .join(' · ')
    return (
      <div>
        <BullBear analysis={analysis} />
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
