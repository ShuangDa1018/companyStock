import { Skeleton } from '@heroui/react'
import { useState } from 'react'
import type { Company, Insight } from '../../../shared/types'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { Paragraph } from './Paragraph'

export function useInsight(company: Company) {
  return useApi<Insight>(api.insight(company.secid))
}

/**
 * 一句话 + 展开说明。
 * A 股：公司披露的主营业务要点（标题 + 经营模式）。
 * 港美股：公司简介的第一句当一句话，其余当说明。不再用营收构成拼句子，下面“钱从哪来”已经画了。
 */
export function briefOf(
  company: Company,
  insight: Insight | undefined,
): { headline: string | null; summary: string | null; fromProfile: boolean } {
  if (insight?.headline)
    return { headline: `${company.name}：${insight.headline}`, summary: insight.summary, fromProfile: false }
  const profile = company.profile?.trim()
  if (!profile)
    return {
      headline: company.industry ? `${company.name}：${company.industry}公司` : null,
      summary: null,
      fromProfile: false,
    }
  const cut = profile.search(/[。！？]/)
  const first = cut >= 0 ? profile.slice(0, cut + 1) : profile
  const rest = cut >= 0 ? profile.slice(cut + 1).trim() : ''
  return { headline: first, summary: rest || null, fromProfile: true }
}

/** 生意段开头：一句话看懂公司做什么 + 常被归入的题材。 */
export function CompanyBrief({ company }: { company: Company }) {
  const { data: insight, loading } = useInsight(company)
  const brief = briefOf(company, insight)
  const tags = insight?.tags.slice(0, 8) ?? []

  return (
    <div className="mb-4 space-y-4">
      <div className="rounded-xl bg-surface-secondary p-4">
        <p className="m-0 text-xs text-muted">一句话看懂</p>
        {loading && !insight && !company.profile ? (
          <Skeleton className="mt-2 h-6 w-2/3 rounded-md" />
        ) : (
          <p className="m-0 mt-1 text-lg font-semibold leading-snug">{brief.headline ?? company.name}</p>
        )}
        {brief.summary ? <Paragraph text={brief.summary} /> : null}
      </div>

      {/* 卖什么、和谁竞争在下面的“钱从哪来”和“对手与位置”里有完整版，这里只留题材标签 */}
      {tags.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted">常被归入的题材</span>
          {tags.map((tag) => (
            <span key={tag} className="rounded-md bg-surface-secondary px-2 py-0.5 text-xs text-foreground/85">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** 核心竞争力与行业背景（公司披露原文，长段落默认折叠）。 */
export function CompanyStrengths({ company }: { company: Company }) {
  const { data: insight } = useInsight(company)
  if (!insight || (!insight.strengths.length && !insight.industryNote)) return null
  return (
    <div className="mt-4 space-y-4">
      {insight.strengths.length ? (
        <div>
          <h3 className="m-0 mb-2 text-sm font-semibold">核心竞争力 · 公司自述</h3>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {insight.strengths.map((point) => (
              <StrengthCard key={point.title} title={point.title} text={point.text} />
            ))}
          </div>
        </div>
      ) : null}
      {insight.industryNote ? (
        <div>
          <h3 className="m-0 mb-1 text-sm font-semibold">行业背景 · {insight.industryNote.title}</h3>
          <Paragraph text={insight.industryNote.text} />
        </div>
      ) : null}
    </div>
  )
}

/** 一条竞争力：默认显示 4 行，点卡片展开全文。 */
function StrengthCard({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 120
  return (
    <div
      id={`edge-${encodeURIComponent(title)}`}
      className="scroll-mt-[calc(var(--header-h)+var(--subnav-h)+12px)] rounded-lg bg-surface-secondary p-3"
    >
      <p className="m-0 text-sm font-medium">{title}</p>
      <p className={`m-0 mt-1 text-[13px] leading-relaxed text-muted ${long && !open ? 'line-clamp-4' : ''}`}>{text}</p>
      {long ? (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="mt-1 cursor-pointer border-0 bg-transparent p-0 text-xs text-link hover:underline"
        >
          {open ? '收起' : '展开全文'}
        </button>
      ) : null}
    </div>
  )
}
