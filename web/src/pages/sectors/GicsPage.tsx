import { Link, useParams } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/misc'
import { countBelow, findNode, type GicsNode, gicsPath, lineage, REPS, repsOf, SECTOR_DESC } from '../../lib/gics'
import { t } from '../../lib/i18n'
import { otherLang, pick } from '../../lib/stocks'
import { themesForNode } from '../../lib/themes'
import { GicsTree } from './GicsTree'
import { Breadcrumbs, Code, Disclaimer, LevelTag, nodeCrumbs, SectionTitle, StockChips, ThemePills, UsOnlyNote } from './parts'

/**
 * GICS 任一级的详情页：/sectors/:code，代码 2 / 4 / 6 / 8 位分别是一级行业、行业组、行业、子行业。
 * 上级页面显示下面的完整分类树；子行业页显示代表公司、同级子行业。
 */
export default function GicsPage() {
  const node = findNode(useParams().code ?? '')
  useDocumentTitle(node ? `${pick(node.name)} · ${t('sectors.title')}` : t('sectors.notFound'))
  if (!node) return <NotFound />

  const chain = lineage(node)
  const themes = themesForNode(node)
  const desc = node.level === 1 ? SECTOR_DESC[node.code] : undefined

  return (
    <article>
      <Breadcrumbs items={[{ to: '/sectors/gics', label: t('sectors.tab.gics') }, ...nodeCrumbs(chain)]} />
      <header>
        <div className="flex items-center gap-2">
          <LevelTag level={node.level} />
          <Code code={node.code} />
        </div>
        <h1 className="m-0 mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{pick(node.name)}</h1>
        <p className="m-0 mt-1 text-sm text-muted">{otherLang(node.name)}</p>
        {desc ? <p className="m-0 mt-3 max-w-3xl text-[15px] leading-relaxed">{pick(desc)}</p> : null}
        {node.level < 4 ? <p className="m-0 mt-2 text-sm text-muted">{countLine(node)}</p> : null}
        <UsOnlyNote />
      </header>

      {node.level < 4 ? <Below node={node} /> : <Leaf node={node} />}

      {themes.length ? (
        <>
          <SectionTitle title={t('sectors.relatedThemes')} hint={t('sectors.relatedThemesHint')} />
          <ThemePills themes={themes} />
        </>
      ) : null}

      <Disclaimer />
    </article>
  )
}

function countLine(node: GicsNode): string {
  const c = countBelow(node)
  const parts: string[] = []
  if (c[2]) parts.push(t('sectors.n.2', { n: c[2] }))
  if (c[3]) parts.push(t('sectors.n.3', { n: c[3] }))
  if (c[4]) parts.push(t('sectors.n.4', { n: c[4] }))
  return t('sectors.contains', { list: parts.join(t('common.enumComma')) })
}

/** 一级行业 / 行业组 / 行业：下面的完整分类树 */
function Below({ node }: { node: GicsNode }) {
  const reps = repsOf(node)
  return (
    <>
      <SectionTitle title={t('sectors.structure')} hint={t('sectors.structureHint')} />
      <div className="panel p-4">
        <GicsTree nodes={node.children} />
      </div>
      {reps.length ? (
        <>
          <SectionTitle title={t('sectors.stocks')} />
          <StockChips secids={reps} />
        </>
      ) : null}
    </>
  )
}

/** 子行业：代表公司 + 同一行业下的其他子行业 */
function Leaf({ node }: { node: GicsNode }) {
  const reps = REPS[node.code] ?? []
  const industry = node.parent!
  const siblings = industry.children.filter((n) => n.code !== node.code)
  return (
    <>
      <SectionTitle title={t('sectors.stocks')} />
      {reps.length ? <StockChips secids={reps} /> : <p className="m-0 text-sm text-muted">{t('sectors.noStocks')}</p>}

      {siblings.length ? (
        <>
          <SectionTitle title={t('sectors.siblings', { name: pick(industry.name) })} />
          <ul className="m-0 list-none space-y-1 p-0">
            {siblings.map((sib) => (
              <li key={sib.code} className="flex items-baseline gap-3 text-sm">
                <Code code={sib.code} className="w-[4.5rem]" />
                <Link to={gicsPath(sib)} className="text-foreground no-underline hover:text-accent">
                  {pick(sib.name)}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  )
}

export function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="m-0 text-lg font-semibold">{t('sectors.notFound')}</p>
      <Link to="/sectors" className="mt-3 inline-block text-sm text-link no-underline hover:underline">
        {t('sectors.backHome')}
      </Link>
    </div>
  )
}
