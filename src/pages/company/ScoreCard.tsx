import { Card, Chip, ProgressBar } from '@heroui/react'
import { Link } from 'react-router-dom'
import { effectiveWeight, type ScoreResult } from '../../lib/score'

const TONE = { good: 'success', mid: 'warning', bad: 'danger' } as const

export function ScoreCard({ result }: { result: ScoreResult }) {
  return (
    <Card>
      <Card.Header className="flex flex-row items-start justify-between gap-3">
        <div>
          <p className="m-0 text-xs text-muted">买入评分</p>
          <p className="num m-0 mt-1 text-5xl font-semibold leading-none tracking-tight">{result.score ?? '—'}</p>
        </div>
        <Chip color={TONE[result.tone]} variant="soft" size="lg">
          {result.verdict}
        </Chip>
      </Card.Header>
      <Card.Content className="flex flex-col gap-3">
        <p className="m-0 text-sm text-muted">{result.lead}</p>
        {result.factors.map((factor) => {
          const weight = effectiveWeight(result.factors, factor.id)
          const fill =
            factor.score == null ? undefined : factor.score >= 66 ? 'success' : factor.score < 45 ? 'danger' : 'accent'
          return (
            <ProgressBar
              key={factor.id}
              aria-label={factor.name}
              value={factor.score ?? 0}
              maxValue={100}
              size="sm"
              color={fill}
            >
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
          )
        })}
      </Card.Content>
      <Card.Footer>
        <Link to="/method" className="text-sm text-link no-underline hover:underline">
          评分是怎么算的 →
        </Link>
      </Card.Footer>
    </Card>
  )
}
