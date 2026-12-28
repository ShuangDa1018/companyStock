import type { Company, UsEnglish } from '../../shared/types'
import { useApi } from '../hooks/useApi'
import { api } from './api'
import { isEn } from './i18n'
import { EXCHANGE_EN, SEGMENT_EN } from '../locales/names.en'
import { SEGMENT_ZH, tidyZh } from '../locales/names.zh'

/**
 * 英文模式下的公司资料。
 * - 美股：名称、简介、行业取 Nasdaq 原文（useUsEnglish）
 * - A 股 / 港股：公司资料只有中文，界面英文、内容照中文显示，页面上注明
 */
export function useUsEnglish(company: Pick<Company, 'secid' | 'kind'>): UsEnglish | undefined {
  const wanted = isEn() && company.kind === 'US'
  return useApi<UsEnglish>(wanted ? api.english(company.secid) : null).data
}

/** 公司名：英文模式优先英文名 */
export function companyName(company: Pick<Company, 'name' | 'englishName'>, en?: UsEnglish): string {
  if (!isEn()) return company.name
  return en?.name ?? company.englishName ?? company.name
}

/** 营收分部、地区名称 */
export function segmentName(name: string): string {
  if (!isEn()) return SEGMENT_ZH[name] ?? tidyZh(name)
  return SEGMENT_EN[name] ?? name
}

/** 英文模式下，A 股 / 港股的公司资料仍是中文 */
export function chineseContentNote(company: Pick<Company, 'kind'>): boolean {
  return isEn() && company.kind !== 'US'
}

export function exchangeName(exchange: string): string {
  return isEn() ? (EXCHANGE_EN[exchange] ?? exchange) : exchange
}
