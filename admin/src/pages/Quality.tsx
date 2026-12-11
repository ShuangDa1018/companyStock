import { useState } from 'react'
import { ErrorText, Loading, PageTitle, Section } from '../components/Layout'
import { useGet } from '../lib/api'
import { type Market, MARKETS, money, pct, ratio, sectorName, siteUrl } from '../lib/format'
import type { QualityProblem, QualityReport } from '../lib/types'

/** 比例类字段按百分比显示，其余按数值 */
const PCT_FIELDS = new Set(['revenueGrowth', 'profitGrowth', 'grossMargin', 'netMargin', 'roe', 'debtAsset', 'ret1m', 'ret6m', 'ret1y', 'upside'])
const FIELD_NAMES: Record<string, string> = {
  pe: '市盈率',
  forwardPE: '预期市盈率',
  pb: '市净率',
  revenueGrowth: '营收增速',
  profitGrowth: '利润增速',
  grossMargin: '毛利率',
  netMargin: '净利率',
  roe: 'ROE',
  debtAsset: '资产负债率',
  currentRatio: '流动比率',
  cashConversion: '现金流 / 净利润',
  ret1m: '1 个月涨幅',
  ret6m: '6 个月涨幅（K 线）',
  ret1y: '1 年涨幅',
  analysts: '分析师覆盖',
  upside: '目标价空间',
  score: '总分',
  currency: '币种',
  missing: '缺失',
  metrics: '原始指标',
}

const fieldName = (f: string) => FIELD_NAMES[f] ?? f
const value = (p: QualityProblem) => (p.value == null ? '' : PCT_FIELDS.has(p.field) ? pct(p.value) : ratio(p.value))

export default function Quality() {
  const [market, setMarket] = useState<Market>('us')
  const { data, error } = useGet<QualityReport>(`/api/admin/quality?market=${market}`)
  return (
    <>
      <PageTitle
        title="数据质量"
        hint="按常识规则扫一遍排行榜里每家公司的原始指标，列出明显不合理的数（多半是数据源的口径、币种问题）和缺得多的字段。"
      />
      <div className="mb-4 flex items-center gap-2">
        {(Object.keys(MARKETS) as Market[]).map((id) => (
          <button key={id} type="button" className={`btn ${market === id ? 'border-accent bg-accent/20' : ''}`} onClick={() => setMarket(id)}>
            {MARKETS[id]}
          </button>
        ))}
        {data?.asOf ? (
          <span className="text-xs text-muted">
            {data.asOf} · {data.total} 家进榜，{data.failed} 家失败
          </span>
        ) : null}
      </div>
      {error ? (
        <ErrorText error={error} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className="space-y-4">
          <Section title="字段覆盖率">
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
              {data.coverage.map((c) => {
                const share = data.total ? c.have / data.total : 0
                const tone = share < 0.7 ? 'bad' : share < 0.9 ? 'warn' : 'good'
                return (
                  <div key={c.field} className="text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted">{fieldName(c.field)}</span>
                      <span className={`num ${tone === 'bad' ? 'text-bad' : tone === 'warn' ? 'text-warn' : ''}`}>
                        {c.have} / {data.total}
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-panel-2">
                      <div className={`h-full ${tone === 'bad' ? 'bg-bad' : tone === 'warn' ? 'bg-warn' : 'bg-good'}`} style={{ width: `${share * 100}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </Section>
          <Section title={`可疑数据（${data.items.length} 家）`}>
            {data.items.length ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th className="px-2 py-2 font-normal">公司</th>
                      <th className="px-2 py-2 font-normal">板块</th>
                      <th className="px-2 py-2 text-right font-normal">总分</th>
                      <th className="px-2 py-2 font-normal">问题</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.secid} className="border-b border-line align-top last:border-b-0">
                        <td className="px-2 py-2">
                          <a href={siteUrl(`/c/${encodeURIComponent(item.secid)}`)} target="_blank" rel="noreferrer" className="font-medium text-fg no-underline hover:text-accent">
                            {item.name}
                          </a>
                          <div className="text-xs text-muted">
                            <span className="num">{item.code}</span> · {money(item.marketCap)}
                          </div>
                        </td>
                        <td className="px-2 py-2 text-xs text-muted">{sectorName(item.sector)}</td>
                        <td className="num px-2 py-2 text-right">{item.score ?? '—'}</td>
                        <td className="px-2 py-2">
                          <ul className="m-0 space-y-0.5 pl-4 text-xs">
                            {item.problems.map((p, i) => (
                              <li key={i}>
                                <span className="text-muted">{fieldName(p.field)}</span> {value(p)} — {p.rule}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="m-0 text-sm text-muted">没有发现可疑数据。</p>
            )}
          </Section>
        </div>
      )}
    </>
  )
}
