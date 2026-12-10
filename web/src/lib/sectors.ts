import { type MessageKey, t } from './i18n'

/** Nasdaq 板块英文原文 → 文案 key；没列到的原样显示 */
const SECTOR_KEYS: Record<string, MessageKey> = {
  Technology: 'ranking.sector.technology',
  Finance: 'ranking.sector.finance',
  'Health Care': 'ranking.sector.healthCare',
  'Consumer Discretionary': 'ranking.sector.consumerDiscretionary',
  'Consumer Staples': 'ranking.sector.consumerStaples',
  Industrials: 'ranking.sector.industrials',
  Energy: 'ranking.sector.energy',
  Utilities: 'ranking.sector.utilities',
  'Real Estate': 'ranking.sector.realEstate',
  Telecommunications: 'ranking.sector.telecommunications',
  'Basic Materials': 'ranking.sector.basicMaterials',
  Miscellaneous: 'ranking.sector.miscellaneous',
}

export function sectorName(sector: string): string {
  if (!sector) return t('ranking.sector.other')
  const key = SECTOR_KEYS[sector]
  return key ? t(key) : sector
}
