import { optionsLearnEn } from '../locales/optionsLearn.en'
import { type OptionsLearnText, optionsLearnZh } from '../locales/optionsLearn.zh'
import { isEn } from './i18n'

export type OptionConcept = {
  id: string
  title: string
  /** 标题旁的小字：中文模式放英文原名 / 缩写（希腊字母放中文含义），英文模式放简短说明 */
  en?: string
  /** 数学符号，如 Δ、σ、K */
  symbol?: string
  summary: string
  detail: string[]
  related?: string[]
}

export type OptionSection = {
  id: string
  title: string
  en?: string
  intro: string
  concepts: OptionConcept[]
}

type ConceptShape = {
  id: ConceptId
  /** 数学符号，如 Δ、σ、K */
  symbol?: string
  related?: string[]
}

type SectionShape = { id: SectionId; concepts: ConceptShape[] }

/**
 * 期权知识库的结构：栏目与条目的顺序、符号、相关条目。
 * 文字在 src/locales/optionsLearn.zh.ts / optionsLearn.en.ts，按 id 对应；新增条目两边都要加。
 */
const STRUCTURE: SectionShape[] = [
  {
    id: 'basics',
    concepts: [
      { id: 'what-is-option', related: ['call-put', 'premium', 'expiration'] },
      { id: 'call-put', symbol: 'C / P', related: ['what-is-option', 'moneyness'] },
      { id: 'strike', symbol: 'K', related: ['moneyness', 'intrinsic-time'] },
      { id: 'expiration', symbol: 'T', related: ['theta', 'premium'] },
      { id: 'premium', related: ['intrinsic-time', 'implied-vol'] },
    ],
  },
  {
    id: 'pricing',
    concepts: [
      { id: 'moneyness', symbol: 'S vs K', related: ['strike', 'intrinsic-time'] },
      { id: 'intrinsic-time', related: ['theta', 'implied-vol'] },
      { id: 'implied-vol', symbol: 'σ', related: ['vega', 'premium'] },
    ],
  },
  {
    id: 'greeks',
    concepts: [
      { id: 'delta', symbol: 'Δ', related: ['gamma', 'call-put'] },
      { id: 'gamma', symbol: 'Γ', related: ['delta', 'theta'] },
      { id: 'theta', symbol: 'Θ', related: ['expiration', 'intrinsic-time'] },
      { id: 'vega', symbol: 'ν', related: ['implied-vol', 'theta'] },
      { id: 'rho', symbol: 'ρ', related: ['delta', 'vega'] },
      { id: 'gamma-exposure', related: ['gamma', 'delta'] },
    ],
  },
  {
    id: 'practice',
    concepts: [
      { id: 'why-options', related: ['covered-call', 'protective-put'] },
      { id: 'covered-call', related: ['why-options', 'call-put'] },
      { id: 'protective-put', related: ['why-options', 'put-spread'] },
      { id: 'put-spread', related: ['why-options', 'risks'] },
      { id: 'risks', related: ['theta', 'implied-vol', 'premium'] },
    ],
  },
]

type ConceptId = keyof OptionsLearnText['concepts']
type SectionId = keyof OptionsLearnText['sections']

const text = (): OptionsLearnText => (isEn() ? optionsLearnEn : optionsLearnZh)

function concept(shape: ConceptShape): OptionConcept {
  const copy = text().concepts[shape.id]
  return {
    id: shape.id,
    title: copy.title,
    en: copy.sub || undefined,
    symbol: shape.symbol,
    summary: copy.summary,
    detail: [...copy.detail],
    related: shape.related,
  }
}

/** 按当前语言取知识库（语言切换时页面整体重挂载，每次渲染现取即可） */
export function optionSections(): OptionSection[] {
  return STRUCTURE.map((section) => {
    const copy = text().sections[section.id]
    return {
      id: section.id,
      title: copy.title,
      en: copy.sub || undefined,
      intro: copy.intro,
      concepts: section.concepts.map(concept),
    }
  })
}

export function findConcept(id: string): OptionConcept | undefined {
  for (const section of optionSections()) {
    const hit = section.concepts.find((item) => item.id === id)
    if (hit) return hit
  }
  return undefined
}
