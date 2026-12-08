import { Card, Chip, ProgressBar } from '@heroui/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Company } from '../../../shared/types'
import { FACTOR_ANCHOR } from '../../lib/narrative'
import { effectiveWeight, VERDICT_BANDS, type ScoreResult } from '../../lib/score'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

/** 侧栏评分卡：总分、结论含义、六项分数（悬停或点击看评分依据）。 */
export function ScoreCard({ result, company }: { result: ScoreResult; company: Company }) {
  const [open, setOpen] = useState<string | null>(null)
  const band = VERDICT_BANDS.find((item) => item.label === result.verdict)
  const active = result.factors.filter((factor) => factor.score != null).length
  const basis = [
    company.reportName ? `财报 ${company.reportName}` : '',
    company.quoteTime ? `行情 ${company.quoteTime.slice(0, 10)}` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card>
      <Card.Header className="flex flex-row items-start justify-between gap-3">
        <div>
          <p className="m-0 text-xs text-muted">买入评分</p>
          <p className="num m-0 mt-1 text-5xl font-semibold leading-none tracking-tight">
            {result.score ?? '—'}
            {result.score != null ? <span className="ml-1 text-base font-normal text-muted">/100</span> : null}
          </p>
        </div>
        <Chip color={TONE[result.tone]} variant="soft" size="lg">
          {result.verdict}
        </Chip>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        {band ? (
          <p className="m-0 text-sm text-muted">
            <span className="num text-foreground">{band.range}</span> 分属于「{band.label}」：{band.text}
          </p>
        ) : (
          <p className="m-0 text-sm text-muted">{result.lead}</p>
        )}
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
                          {factor.score == null ? '不参与' : `权重 ${Math.round(weight * 100)}%`}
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
                    {factor.score != null ? <span className="num ml-2 text-muted">{factor.score} 分</span> : null}
                  </p>
                  <p className="m-0">{factor.note}</p>
                  {anchor ? (
                    <a href={anchor} className="mt-2 inline-block text-link no-underline hover:underline">
                      看正文里的数据 →
                    </a>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          {active} / {result.factors.length} 项参与评分{basis ? ` · ${basis}` : ''}。悬停或点击任一项看评分依据。
        </p>
      </Card.Content>
      <Card.Footer>
        <Link to="/method" className="text-sm text-link no-underline hover:underline">
          评分是怎么算的 →
        </Link>
      </Card.Footer>
    </Card>
  )
}
