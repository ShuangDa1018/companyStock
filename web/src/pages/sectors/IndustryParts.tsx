import { Link } from 'react-router-dom'
import { countBelow, type GicsNode, gicsPath, SECTOR_DESC } from '../../lib/gics'
import { GICS_ANALYSIS, type IndustryStyle, STYLE_LABEL } from '../../lib/gicsAnalysis'
import { t } from '../../lib/i18n'
import { pick } from '../../lib/stocks'
import { Code } from './parts'

/** GICS 行业（第三级）相关的小组件：属性标签、板块全景泳道、行业卡片、位置条 */

const STYLE_TONE: Record<IndustryStyle, string> = {
  cyclical: 'bg-warning/15 text-warning',
  growth: 'bg-success/15 text-success',
  defensive: 'bg-accent/12 text-accent',
  rate: 'bg-default text-muted',
}

const STYLE_BORDER: Record<IndustryStyle, string> = {
  cyclical: 'border-l-warning',
  growth: 'border-l-success',
  defensive: 'border-l-accent',
  rate: 'border-l-muted',
}

export const STYLES: IndustryStyle[] = ['cyclical', 'growth', 'defensive', 'rate']

export function StyleTag({ style }: { style: IndustryStyle }) {
  return <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${STYLE_TONE[style]}`}>{pick(STYLE_LABEL[style])}</span>
}

/** 属性图例 */
export function StyleLegend() {
  return (
    <p className="m-0 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
      {STYLES.map((style) => (
        <span key={style} className="flex items-center gap-1.5">
          <StyleTag style={style} />
          {t(`sectors.style.${style}`)}
        </span>
      ))}
    </p>
  )
}

/** 节点下面的所有行业（第三级） */
export const industriesOf = (node: GicsNode): GicsNode[] =>
  node.level === 3 ? [node] : node.level === 4 ? [node.parent!] : node.children.flatMap(industriesOf)

/** 一个行业的小卡：名称 + 属性，左边框颜色表示属性，悬停显示核心驱动 */
function IndustryChip({ node, current = false }: { node: GicsNode; current?: boolean }) {
  const analysis = GICS_ANALYSIS[node.code]
  return (
    <Link
      to={gicsPath(node)}
      title={analysis ? pick(analysis.driver) : undefined}
      aria-current={current ? 'page' : undefined}
      className={`block rounded-md border border-l-[3px] px-2.5 py-1.5 text-xs no-underline transition-colors ${
        analysis ? STYLE_BORDER[analysis.style] : 'border-l-border'
      } ${current ? 'border-accent bg-accent/12 font-semibold text-accent' : 'border-border text-foreground hover:border-accent/60 hover:text-accent'}`}
    >
      {pick(node.name)}
    </Link>
  )
}

/**
 * 一个一级行业的泳道：左边是名称、说明和数量，右边按行业组分块列出下面的行业。
 * 行业卡左边框颜色表示属性（强周期 / 成长 / 防御 / 利率敏感），悬停显示核心驱动。
 * current：当前所在的行业（位置条里高亮）。
 */
export function SectorLane({ sector, current, compact = false }: { sector: GicsNode; current?: string; compact?: boolean }) {
  const counts = countBelow(sector)
  return (
    <section className={`grid gap-x-8 gap-y-3 ${compact ? '' : 'py-5'} lg:grid-cols-[13rem_minmax(0,1fr)]`}>
      <div>
        <Link to={gicsPath(sector)} className="group flex items-baseline gap-2 text-foreground no-underline">
          <Code code={sector.code} />
          <h3 className="m-0 text-base font-semibold group-hover:text-accent">{pick(sector.name)}</h3>
        </Link>
        <p className="m-0 mt-1.5 text-xs leading-relaxed text-muted">{pick(SECTOR_DESC[sector.code])}</p>
        <p className="m-0 mt-1 text-[11px] text-muted">{t('sectors.countsShort', { groups: counts[2], industries: counts[3], subs: counts[4] })}</p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        {sector.children.map((group) => (
          <div key={group.code} className="min-w-0">
            {sector.children.length > 1 ? (
              <Link to={gicsPath(group)} className="mb-1.5 block text-[11px] font-medium text-muted no-underline hover:text-accent">
                {pick(group.name)}
              </Link>
            ) : null}
            <div className="flex max-w-[26rem] flex-wrap gap-1.5">
              {group.children.map((industry) => (
                <IndustryChip key={industry.code} node={industry} current={industry.code === current} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** 行业卡片：名称、属性、核心驱动和一段结论，用在一级行业和行业组页面 */
export function IndustryCards({ nodes }: { nodes: GicsNode[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {nodes.map((node) => {
        const analysis = GICS_ANALYSIS[node.code]
        return (
          <Link key={node.code} to={gicsPath(node)} className="panel group flex flex-col p-4 text-foreground no-underline hover:border-accent/60">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <Code code={node.code} />
                <h3 className="m-0 text-[15px] font-semibold group-hover:text-accent">{pick(node.name)}</h3>
              </div>
              {analysis ? <StyleTag style={analysis.style} /> : null}
            </div>
            {analysis ? (
              <>
                <p className="m-0 mt-2 text-sm">
                  <span className="text-muted">{t('sectors.driver')}：</span>
                  {pick(analysis.driver)}
                </p>
                <p className="m-0 mt-2 line-clamp-3 text-xs leading-relaxed text-muted">{pick(analysis.summary)}</p>
              </>
            ) : null}
          </Link>
        )
      })}
    </div>
  )
}
