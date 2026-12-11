import { useState } from 'react'
import { postJson } from '../lib/api'
import { MARKETS, time } from '../lib/format'
import type { RankJob } from '../lib/types'

/** 排行榜任务卡片；actions=true 时带“立即重算”按钮 */
export function JobCards({ jobs, actions = false, onChange }: { jobs: RankJob[]; actions?: boolean; onChange?: () => void }) {
  const [message, setMessage] = useState<Record<string, string>>({})
  const rebuild = async (market: RankJob['market']) => {
    if (!window.confirm(`现在重算${MARKETS[market]}排行榜？需要几分钟，会抓取约 300 家公司的数据。`)) return
    try {
      await postJson('/api/admin/ranking/rebuild', { market })
      setMessage((prev) => ({ ...prev, [market]: '已开始' }))
      onChange?.()
    } catch (error) {
      setMessage((prev) => ({ ...prev, [market]: (error as Error).message }))
    }
  }

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {jobs.map((job) => {
        const stale = !job.asOf || job.asOf < job.due || job.outdated
        const status = job.building ? ['计算中', 'text-accent'] : job.queued ? ['已排队', 'text-accent'] : stale ? ['待更新', 'text-warn'] : ['最新', 'text-good']
        const rows: [string, string][] = [
          ['交易日', job.asOf || '—'],
          ['算完时间', time(job.updatedAt)],
          ['进榜 / 股票池', job.pool ? `${job.items} / ${job.pool}` : '—'],
          ['失败家数', String(job.failed)],
          ['下次自动计算', job.off ? '已关闭（RANKING=off）' : time(job.nextRun)],
        ]
        return (
          <div key={job.market} className="rounded-lg border border-line p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{MARKETS[job.market]}排行榜</span>
              <span className={`text-xs ${status[1]}`}>{status[0]}</span>
            </div>
            <dl className="m-0 mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted">{label}</dt>
                  <dd className="num m-0">{value}</dd>
                </div>
              ))}
            </dl>
            {job.outdated ? <p className="m-0 mt-2 text-xs text-warn">库里是旧格式的榜单（没有行业分析指标），需要重算。</p> : null}
            {job.building ? (
              <div className="mt-3">
                <div className="num mb-1 text-right text-xs text-muted">
                  {job.building.done} / {job.building.total}
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-panel-2">
                  <div className="h-full bg-accent transition-all" style={{ width: `${(job.building.done / Math.max(1, job.building.total)) * 100}%` }} />
                </div>
              </div>
            ) : null}
            {actions ? (
              <div className="mt-3 flex items-center gap-3">
                <button type="button" className="btn" disabled={Boolean(job.building) || job.queued} onClick={() => rebuild(job.market)}>
                  立即重算
                </button>
                {message[job.market] ? <span className="text-xs text-muted">{message[job.market]}</span> : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
