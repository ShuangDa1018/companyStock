import { ErrorText, Loading, PageTitle } from '../components/Layout'
import { JobCards } from '../components/JobCards'
import { useGet } from '../lib/api'
import type { Overview } from '../lib/types'

export default function Jobs() {
  const { data, error, reload } = useGet<Overview>('/api/admin/overview', 5_000)
  return (
    <>
      <PageTitle
        title="数据任务"
        hint="排行榜和行业分析每个交易日收盘后自动计算。数据源出过问题、或改了评分规则后，可以在这里手动重算；重算期间前台照常显示旧数据。"
      />
      {error ? <ErrorText error={error} /> : !data ? <Loading /> : <JobCards jobs={data.ranking} actions onChange={reload} />}
    </>
  )
}
