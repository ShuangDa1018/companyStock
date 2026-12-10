import type { MarketKind } from '../../shared/types'
import { isEn, locale, t } from './i18n'

export function currencyName(currency: string | null): string {
  if (isEn()) return currency ?? ''
  if (currency === 'USD') return '美元'
  if (currency === 'HKD') return '港元'
  if (currency === 'CNY') return '人民币'
  return currency ?? ''
}

export function formatPrice(value: number | null, currency: string | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const digits = currency === 'HKD' ? 3 : 2
  const body = value.toLocaleString(locale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  if (currency === 'USD') return `$${body}`
  if (currency === 'CNY') return `¥${body}`
  if (currency === 'HKD') return `HK$${body}`
  return body
}

export function formatPct(value: number | null, signed = false, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const n = value * 100
  const sign = signed && n > 0 ? '+' : ''
  return `${sign}${n.toFixed(digits)}%`
}

/**
 * 同比增速。基数接近零或由亏转盈时，百分比会大到失去意义（如 -3631%），超过 ±500% 只写方向。
 */
export function formatYoY(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value >= 5) return t('format.500')
  if (value <= -5) return t('format.5002')
  return formatPct(value, true, digits)
}

export function formatMultiple(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value < 0) return t('format.loss')
  return isEn() ? `${value.toFixed(digits)}x` : `${value.toFixed(digits)} 倍`
}

export function formatMoney(value: number | null, currency: string | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  let body: string
  if (isEn()) {
    if (abs >= 1e12) body = `${(abs / 1e12).toFixed(2)}T`
    else if (abs >= 1e9) body = `${(abs / 1e9).toFixed(2)}B`
    else if (abs >= 1e6) body = `${(abs / 1e6).toFixed(2)}M`
    else if (abs >= 1e4) body = `${(abs / 1e3).toFixed(1)}K`
    else body = abs.toFixed(0)
  } else if (abs >= 1e12) body = `${(abs / 1e12).toFixed(2)}万亿`
  else if (abs >= 1e8) body = `${(abs / 1e8).toFixed(2)}亿`
  else if (abs >= 1e4) body = `${(abs / 1e4).toFixed(2)}万`
  else body = abs.toFixed(0)
  const unit = currencyName(currency)
  return unit ? `${sign}${body} ${unit}` : `${sign}${body}`
}

/** 不带币种的金额，用在同一币种的列表、图表里。 */
export function formatAmount(value: number | null): string {
  return formatMoney(value, null)
}

export function formatShares(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (isEn()) {
    if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B shares`
    if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M shares`
    if (abs >= 1e4) return `${sign}${(abs / 1e3).toFixed(1)}K shares`
    return `${sign}${abs.toFixed(0)} shares`
  }
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2)} 亿股`
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(2)} 万股`
  return `${sign}${abs.toFixed(0)} 股`
}

export function formatPeople(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (isEn()) return Math.round(value).toLocaleString('en-US')
  if (value >= 10000) return `${(value / 10000).toFixed(2)} 万人`
  return `${Math.round(value).toLocaleString('zh-CN')} 人`
}

export function formatRatio(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return value.toFixed(2)
}

export function websiteHref(site: string): string {
  if (/^https?:\/\//i.test(site)) return site
  return `https://${site}`
}

export function marketStatus(kind: MarketKind, quoteTime: string | null): string {
  if (kind === 'US') return t('format.lastTrade')
  if (!quoteTime) return t('format.lastQuote')
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  const today = `${get('year')}-${get('month')}-${get('day')}`
  const weekday = get('weekday')
  const minutes = Number(get('hour')) * 60 + Number(get('minute'))
  if (quoteTime.slice(0, 10) !== today || weekday === 'Sat' || weekday === 'Sun') return t('format.closed')
  const open =
    kind === 'HK'
      ? (minutes >= 9 * 60 + 30 && minutes < 12 * 60) || (minutes >= 13 * 60 && minutes < 16 * 60)
      : (minutes >= 9 * 60 + 30 && minutes <= 11 * 60 + 30) || (minutes >= 13 * 60 && minutes <= 15 * 60)
  return open ? t('format.open') : t('format.closed')
}

/** 东方财富的报告期名称（“2026财年前三季度”“2025年报”“2026年 三季报”）→ 英文 */
export function reportNameText(name: string | null): string | null {
  if (!name || !isEn()) return name
  const year = /(\d{4})/.exec(name)?.[1] ?? ''
  const fy = name.includes('财年') ? 'FY' : ''
  const tag = (label: string) => `${fy}${year} ${label}`.trim()
  if (/年报|全年/.test(name)) return fy ? `FY${year}` : `${year} annual`
  if (/前三季度|三季报|三季度/.test(name)) return tag('9M')
  if (/中报|半年|上半年/.test(name)) return tag('H1')
  if (/一季报|一季度|第一季/.test(name)) return tag('Q1')
  if (/第二季/.test(name)) return tag('Q2')
  if (/第三季/.test(name)) return tag('Q3')
  if (/第四季/.test(name)) return tag('Q4')
  return name
}
