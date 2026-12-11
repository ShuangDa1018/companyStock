import type { IndustryDimId, IndustryGroup, IndustryReport, IndustrySector, IndustryStatKey } from '../../shared/types'
import { formatMultiple, formatPct, formatRatio, formatYoY } from './format'
import { isEn, type MessageKey, t } from './i18n'
import { sectorName } from './sectors'

/**
 * 行业分析的文字部分：维度名称、结论档位、每个维度的说明和整段分析。
 * 分数由后端算（backend/internal/market/industry.go），这里只负责把数字讲清楚。
 */

export const DIMS: { id: IndustryDimId; weight: number; readonly name: string; readonly how: string }[] = [
  {
    id: 'growth',
    weight: 0.22,
    get name() {
      return t('industry.dim.growth')
    },
    get how() {
      return t('industry.dimHow.growth')
    },
  },
  {
    id: 'profit',
    weight: 0.2,
    get name() {
      return t('industry.dim.profit')
    },
    get how() {
      return t('industry.dimHow.profit')
    },
  },
  {
    id: 'valuation',
    weight: 0.18,
    get name() {
      return t('industry.dim.valuation')
    },
    get how() {
      return t('industry.dimHow.valuation')
    },
  },
  {
    id: 'momentum',
    weight: 0.15,
    get name() {
      return t('industry.dim.momentum')
    },
    get how() {
      return t('industry.dimHow.momentum')
    },
  },
  {
    id: 'health',
    weight: 0.13,
    get name() {
      return t('industry.dim.health')
    },
    get how() {
      return t('industry.dimHow.health')
    },
  },
  {
    id: 'consensus',
    weight: 0.12,
    get name() {
      return t('industry.dim.consensus')
    },
    get how() {
      return t('industry.dimHow.consensus')
    },
  },
]

export type Tone = 'good' | 'mid' | 'bad'

export function industryVerdict(score: number): { label: string; tone: Tone } {
  if (score >= 70) return { label: t('industry.verdict.strong'), tone: 'good' }
  if (score >= 60) return { label: t('industry.verdict.positive'), tone: 'good' }
  if (score >= 50) return { label: t('industry.verdict.neutral'), tone: 'mid' }
  if (score >= 40) return { label: t('industry.verdict.weak'), tone: 'bad' }
  return { label: t('industry.verdict.avoid'), tone: 'bad' }
}

export function scoreTone(score: number | null | undefined): string {
  if (score == null) return 'text-muted'
  if (score >= 66) return 'text-success'
  if (score < 45) return 'text-danger'
  return 'text-foreground'
}

export function barTone(score: number | null | undefined): string {
  if (score == null) return 'bg-default'
  if (score >= 66) return 'bg-success'
  if (score < 45) return 'bg-danger'
  return 'bg-warning'
}

/** 板块 key 放进 URL：空板块（未分类）用 _ */
export const sectorSlug = (key: string) => encodeURIComponent(key || '_')
export const sectorFromSlug = (slug: string) => (slug === '_' ? '' : slug)

export function subName(group: IndustryGroup): string {
  if (isEn()) return group.nameEn || group.name || group.key || t('ranking.sector.other')
  return group.name || group.key || t('ranking.sector.other')
}

/** 在一组同级行业里，某个维度排第几（只算有分、样本够的） */
export function dimRank(groups: IndustryGroup[], group: IndustryGroup, id: IndustryDimId): { rank: number; of: number } | null {
  const mine = group.dims[id]
  if (mine == null || group.thin) return null
  const scored = groups.filter((g) => !g.thin && g.dims[id] != null)
  const rank = scored.filter((g) => (g.dims[id] as number) > mine).length + 1
  return { rank, of: scored.length }
}

const pct = (v: number | null | undefined) => formatPct(v ?? null)
const yoy = (v: number | null | undefined) => formatYoY(v ?? null)
const ret = (v: number | null | undefined) => formatPct(v ?? null, true)
const mult = (v: number | null | undefined) => formatMultiple(v ?? null)

/** 每个维度用到的数字，写成一句说明（括号里是全市场对照） */
export function dimDetail(id: IndustryDimId, group: IndustryGroup, overall: IndustryGroup): string {
  const s = group.stats
  const m = overall.stats
  switch (id) {
    case 'growth':
      return t('industry.detail.growth', {
        rev: yoy(s.revenueGrowth),
        mrev: yoy(m.revenueGrowth),
        profit: yoy(s.profitGrowth),
        up: pct(s.revenueUp),
        fwd: yoy(s.forwardGrowth),
      })
    case 'profit':
      return t('industry.detail.profit', {
        gm: pct(s.grossMargin),
        nm: pct(s.netMargin),
        mnm: pct(m.netMargin),
        roe: pct(s.roe),
        mroe: pct(m.roe),
        loss: pct(s.lossShare),
      })
    case 'valuation':
      return t('industry.detail.valuation', {
        pe: mult(s.pe),
        mpe: mult(m.pe),
        agg: mult(s.peAggregate),
        fpe: mult(s.forwardPE),
        pb: mult(s.pb),
        dy: pct(s.dividendYield),
      })
    case 'momentum':
      return t('industry.detail.momentum', {
        r6: ret(s.ret6m),
        m6: ret(m.ret6m),
        r3: ret(s.ret3m),
        r1y: ret(s.ret1y),
        above: pct(s.aboveMA200),
        pos: pct(s.rangePos),
      })
    case 'health':
      if (group.dims.health == null && s.debtAsset == null) return t('industry.detail.healthFinancial')
      return t('industry.detail.health', {
        debt: pct(s.debtAsset),
        mdebt: pct(m.debtAsset),
        cr: formatRatio(s.currentRatio ?? null),
        cc: formatRatio(s.cashConversion ?? null),
      })
    case 'consensus':
      return t('industry.detail.consensus', {
        positive: pct(s.positive),
        upside: ret(s.upside),
        mupside: ret(m.upside),
        analysts: s.analysts == null ? '—' : Math.round(s.analysts),
      })
  }
}

/** 关键指标对照表：本行业 vs 全市场；better 表示数值越大越好（1）、越小越好（-1）、无所谓好坏（0） */
export const STAT_ROWS: { key: IndustryStatKey; label: MessageKey; fmt: (v: number | null | undefined) => string; better: 1 | -1 | 0 }[][] = [
  [
    { key: 'pe', label: 'industry.stat.pe', fmt: mult, better: -1 },
    { key: 'peAggregate', label: 'industry.stat.peAggregate', fmt: mult, better: -1 },
    { key: 'forwardPE', label: 'industry.stat.forwardPE', fmt: mult, better: -1 },
    { key: 'pb', label: 'industry.stat.pb', fmt: mult, better: -1 },
    { key: 'dividendYield', label: 'industry.stat.dividendYield', fmt: pct, better: 1 },
  ],
  [
    { key: 'revenueGrowth', label: 'industry.stat.revenueGrowth', fmt: yoy, better: 1 },
    { key: 'profitGrowth', label: 'industry.stat.profitGrowth', fmt: yoy, better: 1 },
    { key: 'forwardGrowth', label: 'industry.stat.forwardGrowth', fmt: yoy, better: 1 },
    { key: 'revenueUp', label: 'industry.stat.revenueUp', fmt: pct, better: 1 },
    { key: 'profitUp', label: 'industry.stat.profitUp', fmt: pct, better: 1 },
  ],
  [
    { key: 'grossMargin', label: 'industry.stat.grossMargin', fmt: pct, better: 1 },
    { key: 'netMargin', label: 'industry.stat.netMargin', fmt: pct, better: 1 },
    { key: 'roe', label: 'industry.stat.roe', fmt: pct, better: 1 },
    { key: 'lossShare', label: 'industry.stat.lossShare', fmt: pct, better: -1 },
  ],
  [
    { key: 'debtAsset', label: 'industry.stat.debtAsset', fmt: pct, better: -1 },
    { key: 'currentRatio', label: 'industry.stat.currentRatio', fmt: (v) => formatRatio(v ?? null), better: 1 },
    { key: 'cashConversion', label: 'industry.stat.cashConversion', fmt: (v) => formatRatio(v ?? null), better: 1 },
  ],
  [
    { key: 'ret1m', label: 'industry.stat.ret1m', fmt: ret, better: 1 },
    { key: 'ret3m', label: 'industry.stat.ret3m', fmt: ret, better: 1 },
    { key: 'ret6m', label: 'industry.stat.ret6m', fmt: ret, better: 1 },
    { key: 'ret1y', label: 'industry.stat.ret1y', fmt: ret, better: 1 },
    { key: 'aboveMA200', label: 'industry.stat.aboveMA200', fmt: pct, better: 1 },
    { key: 'rangePos', label: 'industry.stat.rangePos', fmt: pct, better: 0 },
  ],
  [
    { key: 'positive', label: 'industry.stat.positive', fmt: pct, better: 1 },
    { key: 'upside', label: 'industry.stat.upside', fmt: ret, better: 1 },
    { key: 'goodShare', label: 'industry.stat.goodShare', fmt: pct, better: 1 },
    { key: 'weakShare', label: 'industry.stat.weakShare', fmt: pct, better: -1 },
  ],
]

export const STAT_GROUP_TITLES: MessageKey[] = [
  'industry.statGroup.valuation',
  'industry.statGroup.growth',
  'industry.statGroup.profit',
  'industry.statGroup.health',
  'industry.statGroup.momentum',
  'industry.statGroup.consensus',
]

/** 格局：按前三家市值占比分档 */
export function concentrationLabel(top3: number | null | undefined): string {
  if (top3 == null) return '—'
  if (top3 >= 0.75) return t('industry.concentration.high')
  if (top3 >= 0.5) return t('industry.concentration.mid')
  return t('industry.concentration.low')
}

export type Analysis = { summary: string; strengths: string[]; risks: string[]; notes: string[] }

/** 板块的整段分析：一句总评 + 优势 + 风险 + 值得注意的现象 */
export function analyzeSector(sector: IndustrySector, report: IndustryReport, names: Map<string, string>): Analysis {
  const overall = report.overall
  const sectors = report.sectors
  const name = sectorName(sector.key)
  const ranked = sectors.filter((s) => !s.thin && s.score != null).length
  const scored = DIMS.filter((d) => sector.dims[d.id] != null).map((d) => ({ ...d, score: sector.dims[d.id] as number }))
  const best = scored.reduce<(typeof scored)[number] | null>((a, b) => (a == null || b.score > a.score ? b : a), null)
  const worst = scored.reduce<(typeof scored)[number] | null>((a, b) => (a == null || b.score < a.score ? b : a), null)

  let summary: string
  if (sector.score == null) {
    summary = t('industry.analysis.noScore', { name })
  } else {
    const verdict = industryVerdict(sector.score)
    summary = sector.thin
      ? t('industry.analysis.summaryThin', { name, count: sector.count, score: sector.score, verdict: verdict.label })
      : t('industry.analysis.summary', { name, rank: sector.rank, of: ranked, score: sector.score, verdict: verdict.label })
    if (best && worst && best.id !== worst.id) {
      summary += t('industry.analysis.bestWorst', { best: best.name, bs: best.score, worst: worst.name, ws: worst.score })
    }
  }

  const strengths: string[] = []
  const risks: string[] = []
  for (const d of scored) {
    const r = dimRank(sectors, sector, d.id)
    const top = r != null && r.of >= 4 && r.rank <= Math.max(2, Math.round(r.of * 0.25))
    const bottom = r != null && r.of >= 4 && r.rank > r.of - Math.max(2, Math.round(r.of * 0.25))
    const tail = r ? t('industry.analysis.rankTail', { rank: r.rank, of: r.of }) : ''
    const line = `${d.name} ${d.score}${tail}${isEn() ? ': ' : '：'}${dimDetail(d.id, sector, overall)}`
    if (d.score >= 65 || (top && d.score >= 55)) strengths.push(line)
    else if (d.score < 45 || (bottom && d.score < 55)) risks.push(line)
  }

  const notes: string[] = []
  const s = sector.stats
  const dims = sector.dims
  const top3 = s.top3Share
  if (top3 != null && sector.count >= 4) {
    const leaders = sector.leaders.map((id) => names.get(id) ?? id).join(t('common.enumComma'))
    if (top3 >= 0.6) notes.push(t('industry.note.concentrated', { share: pct(top3), leaders }))
    else if (top3 < 0.35) notes.push(t('industry.note.fragmented', { share: pct(top3), count: sector.count }))
  }
  if (dims.valuation != null && dims.growth != null) {
    if (dims.valuation < 45 && dims.growth >= 62) notes.push(t('industry.note.expensiveGrowth'))
    if (dims.valuation >= 62 && dims.growth < 45) notes.push(t('industry.note.valueTrap'))
  }
  const fundamentals = [dims.growth, dims.profit, dims.health].filter((v): v is number => v != null)
  const fundAvg = fundamentals.length ? fundamentals.reduce((a, b) => a + b, 0) / fundamentals.length : null
  if (dims.momentum != null && fundAvg != null) {
    if (dims.momentum >= 65 && fundAvg < 52) notes.push(t('industry.note.priceAhead'))
    if (dims.momentum < 42 && fundAvg >= 60) notes.push(t('industry.note.priceBehind'))
  }
  if (s.ret6m != null && s.aboveMA200 != null && s.ret6m > 0.1 && s.aboveMA200 < 0.5) {
    notes.push(t('industry.note.narrowRally', { ret: ret(s.ret6m), above: pct(s.aboveMA200) }))
  }
  if (s.revenueGrowth != null && s.profitGrowth != null && s.profitGrowth - s.revenueGrowth > 0.1 && s.revenueGrowth < 0.05) {
    notes.push(t('industry.note.marginLed', { rev: yoy(s.revenueGrowth), profit: yoy(s.profitGrowth) }))
  }
  if (s.forwardGrowth != null && s.profitGrowth != null && s.forwardGrowth - s.profitGrowth > 0.1) {
    notes.push(t('industry.note.recoveryExpected', { fwd: yoy(s.forwardGrowth), now: yoy(s.profitGrowth) }))
  }
  if (s.goodShare != null && s.weakShare != null && s.goodShare >= 0.3 && s.weakShare >= 0.3) {
    notes.push(t('industry.note.polarized', { good: pct(s.goodShare), weak: pct(s.weakShare) }))
  }
  // 细分行业里最强、最弱的
  const subs = sector.subs.filter((sub) => !sub.thin && sub.score != null)
  if (subs.length >= 2) {
    const sorted = [...subs].sort((a, b) => (b.score as number) - (a.score as number))
    const hi = sorted[0]
    const lo = sorted[sorted.length - 1]
    if ((hi.score as number) - (lo.score as number) >= 8) {
      notes.push(t('industry.note.subSpread', { hi: subName(hi), hs: hi.score as number, lo: subName(lo), ls: lo.score as number }))
    }
  }
  if (sector.thin) notes.push(t('industry.note.thin', { count: sector.count }))
  return { summary, strengths, risks, notes }
}

/** 总览页的一句话：最强、最弱板块 */
export function marketSummary(report: IndustryReport): string | null {
  const ranked = report.sectors.filter((s) => !s.thin && s.score != null)
  if (ranked.length < 2) return null
  const label = (s: IndustrySector) => (isEn() ? `${sectorName(s.key)} (${s.score})` : `${sectorName(s.key)}（${s.score}）`)
  const sep = t('common.enumComma')
  return t('industry.marketSummary', {
    top: ranked.slice(0, 2).map(label).join(sep),
    bottom: ranked.slice(-2).reverse().map(label).join(sep),
    count: ranked.length,
  })
}
