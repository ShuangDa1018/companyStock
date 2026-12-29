import { Chip, ProgressBar, Skeleton } from '@heroui/react'
import type { IndustryCompany, IndustryReport } from '../../../shared/types'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { isEn, t } from '../../lib/i18n'
import { barTone, industryVerdict, scoreTone } from '../../lib/industry'
import type { MarketId } from '../../lib/market'
import { canSeeScores } from '../../lib/membership'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

/** 读行业分析。路径带上账号和会员状态，登录 / 退出后不会命中另一种状态的缓存（和排行榜一致） */
export function useIndustries(market: MarketId) {
  const auth = useAuth()
  const path = auth.loading ? null : `${api.industries(market)}${auth.user ? `&u=${auth.user.id}&m=${canSeeScores(auth.user) ? 1 : 0}` : ''}`
  const state = useApi<IndustryReport>(path, { refreshMs: 30_000 })
  return { ...state, loading: state.loading || auth.loading }
}

export function companyName(item: Pick<IndustryCompany, 'name' | 'nameEn'>): string {
  return isEn() ? item.nameEn || item.name : item.name
}

export function VerdictChip({ score }: { score: number | null }) {
  if (score == null) return null
  const verdict = industryVerdict(score)
  return (
    <Chip size="sm" variant="soft" color={TONE[verdict.tone]}>
      {verdict.label}
    </Chip>
  )
}

/** 0–100 的横条；marker 是对照值（全市场）的位置 */
export function ScoreBar({ score, marker, className = 'h-1.5' }: { score: number | null; marker?: number | null; className?: string }) {
  return (
    <span className={`relative block w-full overflow-hidden rounded-full bg-default ${className}`}>
      {score != null ? (
        <span className={`animate-grow-x absolute inset-y-0 left-0 rounded-full ${barTone(score)}`} style={{ width: `${score}%` }} />
      ) : null}
      {marker != null ? (
        <span className="absolute inset-y-0 w-0.5 bg-foreground/70" style={{ left: `calc(${marker}% - 1px)` }} />
      ) : null}
    </span>
  )
}

export function ScoreNum({ score, className = '' }: { score: number | null | undefined; className?: string }) {
  return <span className={`num ${scoreTone(score)} ${className}`}>{score ?? '—'}</span>
}

export function Building({ building, hasData }: { building?: { done: number; total: number }; hasData: boolean }) {
  if (!building) return null
  return (
    <div className="mt-4 max-w-md">
      <ProgressBar aria-label={t('ranking.building')} value={building.done} maxValue={Math.max(1, building.total)} size="sm">
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>{hasData ? t('industry.updating') : t('industry.building')}</span>
          <span className="num">
            {building.done} / {building.total}
          </span>
        </div>
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
    </div>
  )
}

export function LoadingRows({ count = 6 }: { count?: number }) {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  )
}
