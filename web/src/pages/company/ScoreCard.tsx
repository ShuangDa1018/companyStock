import { Card, Chip, ProgressBar } from '@heroui/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Company } from '../../../shared/types'
import { useAuth } from '../../lib/auth'
import { reportNameText } from '../../lib/format'
import { t } from '../../lib/i18n'
import { unlockLink } from '../../lib/membership'
import { FACTOR_ANCHOR } from '../../lib/narrative'
import { effectiveWeight, type ScoreResult } from '../../lib/score'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

/** 侧栏评分卡：总分、结论（点击看各档含义）、六项分数（悬停或点击看评分依据）。 */
export function ScoreCard({ result, company }: { result: ScoreResult; company: Company }) {
  const [open, setOpen] = useState<string | null>(null)
  const active = result.factors.filter((factor) => factor.score != null).length
  const basis = [
    company.reportName ? t('company.scoreCard.report', { reportName: reportNameText(company.reportName) ?? company.reportName }) : '',
    company.quoteTime ? t('company.scoreCard.quote', { value: company.quoteTime.slice(0, 10) }) : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card>
      <Card.Header className="flex flex-row items-center justify-between gap-3">
        <p className="m-0 flex items-baseline gap-2.5">
          <span className="text-sm font-medium">{t('company.scoreCard.buyScore')}</span>
          <span className="num text-2xl font-semibold leading-none tracking-tight">{result.score ?? '—'}</span>
        </p>
        {/* 点结论跳到方法页的“从分数到结论”，看每档的含义 */}
        <Link to="/method#verdict" className="no-underline transition-opacity hover:opacity-80">
          <Chip color={TONE[result.tone]} variant="soft" size="lg" className="cursor-pointer">
            {result.verdict}
          </Chip>
        </Link>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {result.factors.map((factor) => {
            const weight = effectiveWeight(result.factors, factor.id)
            const fill =
              factor.score == null
                ? undefined
                : factor.score >= 66
                  ? 'success'
                  : factor.score < 45
                    ? 'danger'
                    : 'accent'
            const on = open === factor.id
            const anchor = factor.score == null ? null : `#${FACTOR_ANCHOR[factor.id] ?? factor.id}`
            return (
              <li key={factor.id} className="group relative">
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setOpen(on ? null : factor.id)}
                  className={`-mx-2 block w-[calc(100%+1rem)] cursor-pointer rounded-md border-0 bg-transparent px-2 py-1.5 text-left text-foreground transition-colors hover:bg-surface-secondary ${on ? 'bg-surface-secondary' : ''}`}
                >
                  <ProgressBar aria-label={factor.name} value={factor.score ?? 0} maxValue={100} size="sm" color={fill}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span>{factor.name}</span>
                      <span className="flex items-baseline gap-2">
                        <span className="text-[11px] text-muted">
                          {factor.score == null
                            ? t('company.scoreCard.notScored')
                            : t('company.scoreCard.weight', { weight: Math.round(weight * 100) })}
                        </span>
                        <b className="num w-7 text-right font-medium">{factor.score ?? '—'}</b>
                      </span>
                    </div>
                    <ProgressBar.Track>
                      <ProgressBar.Fill />
                    </ProgressBar.Track>
                  </ProgressBar>
                </button>
                {/* 依据默认收起：大屏悬停时浮在卡片左侧，点击可固定；小屏点击后在行内展开 */}
                <div
                  role="note"
                  className={[
                    'mt-1 rounded-lg border border-border bg-overlay p-3 text-xs leading-relaxed text-foreground/85 shadow-lg',
                    'lg:absolute lg:top-0 lg:right-full lg:z-40 lg:mt-0 lg:mr-4 lg:w-80',
                    on ? 'block' : 'hidden lg:group-hover:block',
                  ].join(' ')}
                >
                  <p className="m-0 mb-1 font-medium text-foreground">
                    {factor.name}
                    {factor.score != null ? (
                      <span className="num ml-2 text-muted">{t('company.scoreCard.pts', { score: factor.score })}</span>
                    ) : null}
                  </p>
                  <p className="m-0">{factor.note}</p>
                  {anchor ? (
                    <a href={anchor} className="mt-2 inline-block text-link no-underline hover:underline">
                      {t('company.scoreCard.seeDataReport')}
                    </a>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          {t('company.scoreCard.itemsScoredHoverOr', { active, length: result.factors.length, value: basis ? ` · ${basis}` : '' })}{' '}
          <Link to="/method" className="text-link no-underline hover:underline">
            {t('company.scoreCard.howScoreWorks')}
          </Link>
        </p>
      </Card.Content>
    </Card>
  )
}

/** 示意用的假分数，只在模糊层下面出现，不是任何公司的真实数据 */
const GHOST = [72, 58, 81, 64, 47, 69]

/** 非会员看到的评分卡：标题照常显示，下面整块重度模糊；模糊层里只有假占位，不渲染真实分数、结论和单项。 */
export function LockedScoreCard() {
  const { user } = useAuth()
  const unlock = unlockLink(user, window.location.pathname)
  return (
    <Card>
      <Card.Header className="flex flex-row items-center justify-between gap-3">
        <span className="text-sm font-medium">{t('company.scoreCard.buyScore')}</span>
        <Chip color="warning" variant="soft" size="sm">
          {t('company.scoreCard.lockedTitle')}
        </Chip>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <div className="relative">
          <div aria-hidden className="pointer-events-none flex select-none flex-col gap-3 blur-[6px]">
            <div className="flex items-center justify-between">
              <span className="num text-3xl font-semibold">68</span>
              <span className="h-7 w-16 rounded-full bg-success/30" />
            </div>
            {GHOST.map((v, i) => (
              <div key={i}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="h-3 w-14 rounded bg-foreground/25" />
                  <span className="num text-muted">{v}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
                  <div className={`h-full rounded-full ${v >= 66 ? 'bg-success' : v < 50 ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${v}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-0 grid place-items-center p-2">
            <div className="rounded-xl border border-border bg-[var(--overlay)] px-4 py-4 text-center shadow-lg">
              <span className="mx-auto grid size-9 place-items-center rounded-full bg-warning/15 text-warning" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <p className="m-0 mt-2 text-xs leading-relaxed text-muted">{t('company.scoreCard.lockedHint')}</p>
              <Link to={unlock.to} className={`${unlock.className} mt-3 px-5 py-2 text-sm`}>
                {unlock.label}
              </Link>
            </div>
          </div>
        </div>
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          {t('company.scoreCard.lockedInvite')}{' '}
          <Link to="/method" className="text-link no-underline hover:underline">
            {t('company.scoreCard.howScoreWorks')}
          </Link>
        </p>
      </Card.Content>
    </Card>
  )
}
