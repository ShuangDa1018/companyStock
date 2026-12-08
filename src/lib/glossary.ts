/**
 * 指标中文名 → 英文缩写/原名。行业里常直接说英文（PE、ROE），页面上把它注在中文旁边。
 * 只收真正常用的；不在表里的标签原样显示。
 */
const TERMS: Record<string, string> = {
  总市值: 'Market Cap',
  市盈率: 'PE',
  预期市盈率: 'Forward PE',
  市净率: 'PB',
  每股收益: 'EPS',
  每股净资产: 'BPS',
  股息率: 'Dividend Yield',
  营收: 'Revenue',
  归母净利润: 'Net Profit',
  营收同比: 'Revenue YoY',
  利润同比: 'Profit YoY',
  毛利率: 'Gross Margin',
  净利率: 'Net Margin',
  净资产收益率: 'ROE',
  总资产收益率: 'ROA',
  资产负债率: 'Debt Ratio',
  流动比率: 'Current Ratio',
  速动比率: 'Quick Ratio',
  经营现金流: 'Operating CF',
  换手率: 'Turnover',
  成交额: 'Amount',
  成交量: 'Volume',
  '200 日均线': 'MA200',
  '52 周区间': '52W Range',
  今开: 'Open',
  最高: 'High',
  最低: 'Low',
  昨收: 'Prev Close',
}

export function termEn(label: string): string | undefined {
  if (TERMS[label]) return TERMS[label]
  // 「2026 预期市盈率」「净资产收益率（年化）」这类带年份或括注的标签
  const tail = label.replace(/^\d{4}\s*/, '').replace(/（[^）]*）$/, '')
  return TERMS[tail]
}
