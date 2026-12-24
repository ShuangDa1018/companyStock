import { Card, Skeleton } from '@heroui/react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import type { Company, NewsItem } from '../../../shared/types'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { isEn, t } from '../../lib/i18n'

const PREVIEW = 8

const PLACE =
  /^(中国|贵州|上海|北京|深圳|广州|江苏|浙江|山东|广东|四川|重庆|天津|福建|安徽|湖南|湖北|河南|河北|山西|陕西|云南|江西|辽宁|吉林|黑龙江|内蒙古|新疆|西藏|海南|甘肃|宁夏|青海|广西)/
const SUFFIX = /(-[A-Z]{1,2}|股份|集团|控股|公司|ADR)$/

/** 标题里可能出现的公司叫法：全称、去掉“-W / 控股”之类后缀、去掉地名前缀（贵州茅台 → 茅台） */
function aliasesOf(company: Company): string[] {
  const base = company.name.replace(/\s+/g, '')
  const trimmed = base.replace(SUFFIX, '')
  const short = trimmed.replace(PLACE, '')
  return [...new Set([base, trimmed, short])].filter((name) => name.length >= 2)
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * “2026-12-08 18:26:27” → 今天显示时刻，今年显示月日，更早带年份。
 * 英文源只有日期（“2026-12-08”）：今天显示 Today，其余显示 Dec 8。
 */
function when(time: string, now = new Date()): string {
  const [date, clock = ''] = time.split(' ')
  const [year, month, day] = date.split('-')
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  if (date === today) return clock ? clock.slice(0, 5) : t('company.news.today')
  if (isEn()) {
    const label = `${MONTHS_EN[Number(month) - 1] ?? month} ${Number(day)}`
    return Number(year) === now.getFullYear() ? label : `${label}, ${year}`
  }
  if (Number(year) === now.getFullYear()) return `${Number(month)}-${Number(day)}`
  return `${year}-${month}-${day}`
}

/** 日期标签：今天 / 今年的月日 / 更早带年份（不含时刻） */
function dayOf(time: string, now = new Date()): string {
  return when(time.split(' ')[0], now)
}

/** 小时间线：左侧一条竖线，按日期分组，日期只写一次；每条新闻一个圆点、时刻 + 来源、标题最多两行 */
function NewsList({ items }: { items: NewsItem[] }) {
  const groups: { day: string; items: NewsItem[] }[] = []
  for (const item of items) {
    const day = dayOf(item.time)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return (
    <ol className="relative m-0 ml-1 list-none border-l border-muted/30 p-0">
      {groups.map((group, g) => (
        <li key={group.day + g} className="relative pb-3 pl-4 last:pb-0">
          <span
            aria-hidden
            className={`absolute top-1 -left-[5px] size-2.5 rounded-full ring-2 ring-surface ${g === 0 ? 'bg-accent' : 'bg-muted'}`}
          />
          <div className="mb-1 text-xs font-medium text-foreground">{group.day}</div>
          <ul className="m-0 list-none space-y-2 p-0">
            {group.items.map((item) => {
              const clock = item.time.split(' ')[1]?.slice(0, 5)
              return (
                <li key={item.id} className="relative">
                  <span aria-hidden className="absolute top-[7px] -left-[18.5px] size-1.5 rounded-full bg-muted/50" />
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="line-clamp-2 text-[13px] leading-snug text-foreground no-underline hover:text-accent"
                    title={item.title}
                  >
                    {item.title}
                  </a>
                  {clock || item.source ? (
                    <span className="num block text-[11px] leading-4 text-muted" title={item.time}>
                      {[clock, item.source].filter(Boolean).join(' · ')}
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </li>
      ))}
    </ol>
  )
}

/**
 * 右侧栏的新闻卡片（评分卡下面）。标题里点名这家公司的排在前面；
 * 数据源会把盘面综述、资金流向这类“顺带提到”的稿子也挂在个股下，收进“其他报道”。
 * 英文模式的美股改用 Nasdaq 英文新闻，按原顺序列出，不做点名拆分。
 */
export function CompanyNews({ company }: { company: Company }) {
  const english = isEn() && company.kind === 'US'
  const { data, loading, error } = useApi<{ items: NewsItem[] }>(api.news(company.secid, english ? 'en' : 'zh'))
  const [open, setOpen] = useState(false)
  const [showOther, setShowOther] = useState(false)

  if (loading && !data) {
    return (
      <NewsCard>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-5/6 rounded-md" />
          <Skeleton className="h-4 w-full rounded-md" />
        </div>
      </NewsCard>
    )
  }
  if (error || !data?.items.length) {
    return (
      <NewsCard>
        <p className="m-0 text-sm text-muted">{error ? t('company.news.failed') : t('company.news.empty')}</p>
      </NewsCard>
    )
  }

  const aliases = english ? [] : aliasesOf(company)
  const named = english ? data.items : data.items.filter((item) => aliases.some((name) => item.title.includes(name)))
  const other = data.items.filter((item) => !named.includes(item))
  const main = named.length ? named : other
  const rest = named.length ? other : []
  const shown = open ? main : main.slice(0, PREVIEW)
  const hidden = main.length - shown.length

  return (
    <NewsCard>
      <NewsList items={shown} />
      <div className="mt-2 flex flex-wrap gap-4 text-xs">
        {hidden > 0 || (open && main.length > PREVIEW) ? (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-accent hover:underline"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? t('company.news.showLess') : t('company.news.showMore', { hidden })}
          </button>
        ) : null}
        {rest.length ? (
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-accent hover:underline"
            onClick={() => setShowOther((value) => !value)}
          >
            {showOther
              ? t('company.news.hideOtherCoverage')
              : t('company.news.otherStoriesMarketWraps', { length: rest.length })}
          </button>
        ) : null}
      </div>
      {showOther ? (
        <div className="mt-2 opacity-80">
          <NewsList items={rest} />
        </div>
      ) : null}
      <p className="m-0 mt-2 text-xs text-muted">
        {english
          ? 'Source: Nasdaq. Click a headline to read the original.'
          : t('company.news.sourceEastmoneyStockNews')}
      </p>
    </NewsCard>
  )
}

function NewsCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <Card.Header>
        <Card.Title className="text-sm">{t('company.news.title')}</Card.Title>
      </Card.Header>
      <Card.Content>{children}</Card.Content>
    </Card>
  )
}
