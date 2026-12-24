// 公司详情页统一在新标签页打开：列表页（排行榜、热力图、主题……）保持原样，方便对比多家公司。
export const NEW_TAB = { target: '_blank', rel: 'noopener' } as const

export function openCompany(href: string) {
  window.open(href, '_blank', 'noopener')
}
