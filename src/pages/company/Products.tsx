import { useState } from 'react'
import type { Company } from '../../../shared/types'

const PREVIEW = 10

/**
 * 生意段：公司实际卖哪些产品 + 公司披露的经营数据（产量、销量、产能、市占率……）。
 * 都是公司在定期报告里披露、经同花顺 F10 整理的原值，不做推算。仅 A 股。
 */
export function ProductFacts({ company }: { company: Company }) {
  const [open, setOpen] = useState(false)
  const info = company.products
  if (!info) return null
  const metrics = open ? info.metrics : info.metrics.slice(0, PREVIEW)
  const hidden = info.metrics.length - metrics.length
  return (
    <div className="mt-5">
      <h3 className="m-0 mb-2 text-sm font-semibold">有哪些产品</h3>
      {info.names.length ? (
        <div className="flex flex-wrap gap-1.5">
          {info.names.map((name) => (
            <span key={name} className="rounded-md border border-border px-2 py-0.5 text-sm">
              {name}
            </span>
          ))}
        </div>
      ) : info.types ? (
        <p className="m-0 text-sm">{info.types}</p>
      ) : null}

      {info.metrics.length ? (
        <>
          <p className="m-0 mt-4 mb-1 text-xs text-muted">经营数据 · 每项取最新一期</p>
          <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
            {metrics.map((item) => (
              <div
                key={item.name}
                className="flex items-baseline justify-between gap-3 border-b border-separator py-1.5 text-sm"
              >
                <dt className="min-w-0 truncate" title={item.name}>
                  {item.name}
                </dt>
                <dd className="m-0 shrink-0 text-right">
                  <span className="num font-medium">{item.value}</span>
                  <span className="num ml-2 text-xs text-muted">{item.period}</span>
                </dd>
              </div>
            ))}
          </dl>
          {hidden > 0 || open ? (
            <button
              type="button"
              className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs text-accent hover:underline"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? '收起' : `展开其余 ${hidden} 项`}
            </button>
          ) : null}
        </>
      ) : null}
      <p className="m-0 mt-2 text-xs text-muted">
        公司在定期报告中披露，经{' '}
        <a href={info.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
          同花顺 F10
        </a>{' '}
        整理。
      </p>
    </div>
  )
}
