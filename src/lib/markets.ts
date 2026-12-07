/** 首页与行情条展示的公司。改这里即可调整首页内容。 */
export type Featured = { secid: string; name: string; hint: string }

export const FEATURED: Featured[] = [
  { secid: '1.600519', name: '贵州茅台', hint: '白酒 · 沪A' },
  { secid: '0.300750', name: '宁德时代', hint: '电池 · 深A' },
  { secid: '116.00700', name: '腾讯控股', hint: '互联网 · 港股' },
  { secid: '116.03690', name: '美团', hint: '本地生活 · 港股' },
  { secid: '105.AAPL', name: '苹果', hint: '消费电子 · 美股' },
  { secid: '105.NVDA', name: '英伟达', hint: '半导体 · 美股' },
  { secid: '105.MSFT', name: '微软', hint: '软件 · 美股' },
  { secid: '105.TSLA', name: '特斯拉', hint: '汽车 · 美股' },
]

/** 期权首页的常用标的（美股期权最活跃的一批）。secid 用于取现价。 */
export const OPTION_POPULAR: Featured[] = [
  { secid: '105.AAPL', name: '苹果', hint: '个股' },
  { secid: '105.NVDA', name: '英伟达', hint: '个股' },
  { secid: '105.TSLA', name: '特斯拉', hint: '个股' },
  { secid: '105.MSFT', name: '微软', hint: '个股' },
  { secid: '105.AMZN', name: '亚马逊', hint: '个股' },
  { secid: '105.META', name: 'Meta', hint: '个股' },
  { secid: '107.SPY', name: '标普 500 ETF', hint: 'ETF' },
  { secid: '105.QQQ', name: '纳指 100 ETF', hint: 'ETF' },
]

/** 美股 secid（105 纳斯达克 / 106 纽交所 / 107 美交所）→ 代码；其他市场返回 null */
export function usSymbolOf(secid: string): string | null {
  const match = /^(105|106|107)\.([A-Z0-9.]+)$/i.exec(secid)
  return match ? match[2].toUpperCase() : null
}

/** 期权相关路由，集中在这里方便改 */
export const optionsPath = {
  home: '/options',
  chain: (symbol: string, view?: 'greeks') => `/options/${encodeURIComponent(symbol.toUpperCase())}${view ? `?v=${view}` : ''}`,
  learn: (concept?: string) => `/options/learn${concept ? `?c=${concept}` : ''}`,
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
