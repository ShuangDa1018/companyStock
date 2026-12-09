import { type MessageKey, t } from './i18n'
import type { MarketId } from './market'

/** 首页与行情条展示的公司，按市场分。改这里即可调整首页内容。 */
export type Featured = { secid: string; name: string; hint: string }

/** 名称、说明随界面语言切换（getter，读的时候按当前语言取）；文案在 locales 的 markets.* */
function item(secid: string, name: MessageKey, hint: MessageKey): Featured {
  return {
    secid,
    get name() {
      return t(name)
    },
    get hint() {
      return t(hint)
    },
  }
}

export const FEATURED: Record<MarketId, Featured[]> = {
  us: [
    item('105.AAPL', 'markets.name.apple', 'markets.hint.consumerElectronics'),
    item('105.NVDA', 'markets.name.nvidia', 'markets.hint.semiconductors'),
    item('105.MSFT', 'markets.name.microsoft', 'markets.hint.software'),
    item('105.GOOGL', 'markets.name.alphabet', 'markets.hint.internet'),
    item('105.AMZN', 'markets.name.amazon', 'markets.hint.eCommerceCloud'),
    item('105.META', 'markets.name.meta', 'markets.hint.socialMedia'),
    item('105.TSLA', 'markets.name.tesla', 'markets.hint.autos'),
    item('105.AVGO', 'markets.name.broadcom', 'markets.hint.semiconductors'),
  ],
  cn: [
    item('1.600519', 'markets.name.kweichowMoutai', 'markets.hint.baijiuShanghai'),
    item('0.300750', 'markets.name.catl', 'markets.hint.batteriesShenzhen'),
    item('0.002594', 'markets.name.byd', 'markets.hint.autosShenzhen'),
    item('1.600036', 'markets.name.chinaMerchantsBank', 'markets.hint.bankingShanghai'),
    item('116.00700', 'markets.name.tencent', 'markets.hint.internetHk'),
    item('116.03690', 'markets.name.meituan', 'markets.hint.localServicesHk'),
    item('116.09988', 'markets.name.alibaba', 'markets.hint.eCommerceHk'),
    item('116.01810', 'markets.name.xiaomi', 'markets.hint.consumerElectronicsHk'),
  ],
}

/** 期权首页的常用标的（美股期权最活跃的一批）。secid 用于取现价。 */
export const OPTION_POPULAR: Featured[] = [
  item('105.AAPL', 'markets.name.apple', 'markets.hint.stock'),
  item('105.NVDA', 'markets.name.nvidia', 'markets.hint.stock'),
  item('105.TSLA', 'markets.name.tesla', 'markets.hint.stock'),
  item('105.MSFT', 'markets.name.microsoft', 'markets.hint.stock'),
  item('105.AMZN', 'markets.name.amazon', 'markets.hint.stock'),
  item('105.META', 'markets.name.meta', 'markets.hint.stock'),
  item('107.SPY', 'markets.name.sp500Etf', 'markets.hint.etf'),
  item('105.QQQ', 'markets.name.nasdaq100Etf', 'markets.hint.etf'),
]

/** 美股 secid（105 纳斯达克 / 106 纽交所 / 107 美交所）→ 代码；其他市场返回 null */
export function usSymbolOf(secid: string): string | null {
  const match = /^(105|106|107)\.([A-Z0-9.]+)$/i.exec(secid)
  return match ? match[2].toUpperCase() : null
}

/** 期权相关路由，集中在这里方便改 */
export const optionsPath = {
  home: '/options',
  chain: (symbol: string, view?: 'greeks' | 'gex') =>
    `/options/${encodeURIComponent(symbol.toUpperCase())}${view ? `?v=${view}` : ''}`,
  learn: (concept?: string) => `/learn${concept ? `?c=${concept}` : ''}`,
}

/** 美股常规交易时段（美东 9:30–16:00，周一至周五；不含节假日判断） */
export function usMarketOpen(now = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  if (get('weekday') === 'Sat' || get('weekday') === 'Sun') return false
  const minutes = Number(get('hour')) * 60 + Number(get('minute'))
  return minutes >= 9 * 60 + 30 && minutes < 16 * 60
}
