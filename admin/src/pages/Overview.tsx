import { ErrorText, Loading, PageTitle, Section } from '../components/Layout'
import { JobCards } from '../components/JobCards'
import { useGet } from '../lib/api'
import type { Overview as Data } from '../lib/types'

export default function Overview() {
  const { data, error } = useGet<Data>('/api/admin/overview', 30_000)
  return (
    <>
      <PageTitle title="概览" />
      {error ? <ErrorText error={error} /> : !data ? <Loading /> : <Body data={data} />}
    </>
  )
}

function Body({ data }: { data: Data }) {
  const u = data.users
  const tiles: [string, number][] = [
    ['用户总数', u.total],
    ['有效会员', u.members],
    ['7 天新增', u.new7],
    ['30 天新增', u.new30],
    ['7 天内登录', u.active7],
    ['登录中', u.online],
    ['Google 账号', u.google],
    ['已停用', u.disabled],
  ]
  const peak = Math.max(1, ...u.daily.map((d) => d.count))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {tiles.map(([label, value]) => (
          <div key={label} className="panel p-3">
            <div className="text-xs text-muted">{label}</div>
            <div className="num mt-1 text-2xl font-semibold">{value}</div>
          </div>
        ))}
      </div>
      <Section title="最近 30 天每日注册">
        <div className="flex h-32 items-end gap-1">
          {u.daily.map((d) => (
            <div key={d.date} className="flex h-full flex-1 items-end" title={`${d.date}：${d.count}`}>
              <div className="w-full rounded-t bg-accent/70" style={{ height: `${(d.count / peak) * 100}%`, minHeight: d.count ? 3 : 1 }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{u.daily[0]?.date}</span>
          <span>{u.daily[u.daily.length - 1]?.date}</span>
        </div>
      </Section>
      <Section title="数据任务">
        <JobCards jobs={data.ranking} />
      </Section>
    </div>
  )
}
