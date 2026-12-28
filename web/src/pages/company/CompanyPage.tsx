import { Button, Card, Chip, Skeleton } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Company } from '../../../shared/types'
import { Panel } from '../../components/ui/Panel'
import { useDocumentTitle, useScrollingSticky } from '../../hooks/misc'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { chineseContentNote, companyName, useUsEnglish } from '../../lib/english'
import { isEn, t } from '../../lib/i18n'
import { usSymbolOf } from '../../lib/markets'
import { canSeeScores } from '../../lib/membership'
import { buildStory } from '../../lib/narrative'
import { remember } from '../../lib/recent'
import { scoreCompany } from '../../lib/score'
import { type ChainResult, CompanyChain, showChain } from './CompanyChain'
import { KeyStats } from './KeyStats'
import { CompanyNews } from './News'
import { LockedScoreCard, ScoreCard } from './ScoreCard'
import { SectionNav } from './SectionNav'
import { Paragraph } from './Paragraph'
import { SECTION_SLOTS } from './sections'
import { SymbolHeader } from './SymbolHeader'

export default function CompanyPage() {
  const secid = decodeURIComponent(useParams().secid ?? '')
  const { data: company, error, loading } = useApi<Company>(secid ? api.company(secid) : null)

  const en = useUsEnglish(company ?? { secid, kind: usSymbolOf(secid) ? 'US' : 'A' })
  useDocumentTitle(company ? `${companyName(company, en)} ${company.code}` : error ? t('company.companyPage.notFound') : null)

  useEffect(() => {
    if (company) remember({ secid: company.secid, name: company.name, code: company.code, exchange: company.exchange })
  }, [company])

  return (
    <>
      {loading ? <CompanySkeleton /> : error || !company ? <CompanyError message={error} /> : <Dossier company={company} />}
    </>
  )
}

function Dossier({ company }: { company: Company }) {
  const score = useMemo(() => scoreCompany(company), [company])
  const aside = useScrollingSticky<HTMLElement>()
  // 买入评分只给会员看（分析文字和数据不受限）
  const auth = useAuth()
  const story = useMemo(() => buildStory(company, score), [company, score])
  // AI 产业链：登录状态变了要重新取（登录后才会触发生成）；生成中每 8 秒刷新一次
  const chainPath = auth.loading ? null : `${api.chain(company.secid)}&u=${auth.user ? 1 : 0}`
  const [chainPending, setChainPending] = useState(false)
  const chain = useApi<ChainResult>(chainPath, { refreshMs: chainPending ? 8000 : null })
  useEffect(() => setChainPending(chain.data?.status === 'pending'), [chain.data])
  const hasChain = showChain(chain.data)
  // 没有文字也没有图表的段落直接不渲染
  const sections = story.sections
    .map((section) => ({ section, slot: SECTION_SLOTS[section.id]?.(company) ?? {} }))
    .filter(({ section, slot }) => section.paragraphs.length || slot.before || slot.after)
    // 段落可能被跳过，序号按实际渲染的位置重排
    .map(({ section, slot }, i) => ({ section: { ...section, index: String(i + 1).padStart(2, '0') }, slot }))
  const nav = [
    ...sections.map(({ section }) => ({ id: section.id, label: section.title })),
    ...(hasChain ? [{ id: 'chain', label: t('company.chain.title') }] : []),
    { id: 'risks', label: t('company.companyPage.risks') },
  ]

  return (
    <article>
      <SymbolHeader company={company} />
      {chineseContentNote(company) ? (
        <p className="m-0 mt-3 text-xs text-muted">
          Company filings and descriptions for China/Hong Kong listings are shown in Chinese.
        </p>
      ) : null}
      <SectionNav items={nav} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          {sections.map(({ section, slot }) => {
            return (
              <Panel key={section.id} id={section.id} index={section.index} title={section.title}>
                {slot.before}
                {section.paragraphs.map((text, i) => (
                  <Paragraph key={`${section.id}-${i}`} text={text} />
                ))}
                {slot.after}
              </Panel>
            )
          })}

          {hasChain && chain.data ? (
            <Panel id="chain" index={String(sections.length + 1).padStart(2, '0')} title={t('company.chain.title')}>
              <CompanyChain data={chain.data} name={isEn() ? (company.englishName ?? company.name) : company.name} />
            </Panel>
          ) : null}

          <Panel id="risks" index={String(sections.length + (hasChain ? 2 : 1)).padStart(2, '0')} title={t('company.companyPage.risks')}>
            <ul className="m-0 list-none space-y-2 p-0">
              {story.risks.map((risk) => (
                <li key={risk} className="flex max-w-[72ch] gap-2.5 text-sm leading-relaxed">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                  {risk}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* 吸顶但不另开滚动条：比一屏高时跟着页面滚，见 useScrollingSticky */}
        <aside ref={aside} className="order-first space-y-4 lg:sticky lg:order-none">
          {auth.loading ? (
            <Skeleton className="h-72 rounded-2xl" />
          ) : canSeeScores(auth.user) ? (
            <ScoreCard result={score} company={company} />
          ) : (
            <LockedScoreCard />
          )}
          <CompanyNews company={company} />
          <KeyStats company={company} />
        </aside>
      </div>
    </article>
  )
}

function CompanySkeleton() {
  return (
    <div aria-busy="true" aria-label={t('company.companyPage.loadingQuotesFinancialsEstimates')}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 rounded-md" />
          <Skeleton className="h-4 w-32 rounded-md" />
        </div>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-[420px] rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

function CompanyError({ message }: { message: string }) {
  const navigate = useNavigate()
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <Card.Header>
        <Chip size="sm" color="danger" variant="soft">
          {t('company.companyPage.notFound')}
        </Chip>
        <Card.Title className="mt-2 text-xl">{t('company.companyPage.weCouldntLoadCompany')}</Card.Title>
        <Card.Description>
          {message || t('company.companyPage.publicDataSourcesReturned')}
        </Card.Description>
      </Card.Header>
      <Card.Footer className="gap-2">
        <Button onPress={() => window.location.reload()}>{t('company.companyPage.retry')}</Button>
        <Button variant="secondary" onPress={() => navigate('/companies')}>
          {t('company.companyPage.tryAnother')}
        </Button>
      </Card.Footer>
    </Card>
  )
}
