import { useSyncExternalStore } from 'react'
import { en } from '../locales/en'
import { type MessageKey, zh } from '../locales/zh'

/**
 * 界面语言。文案放在 src/locales/zh.ts、en.ts，代码里用 t('模块.用途', 参数) 取。
 * 切换语言时 App 根节点按语言重新挂载，所以 t() 可以在组件外（评分、叙述、格式化）直接用。
 */
export type Lang = 'zh' | 'en'

const KEY = 'wenpiao.lang'
const listeners = new Set<() => void>()

/** 浏览器语言：按偏好顺序找第一个中文或英文，都没有就用英文 */
function browserLang(): Lang {
  const list = typeof navigator === 'undefined' ? [] : (navigator.languages?.length ? navigator.languages : [navigator.language])
  for (const item of list) {
    const code = item?.toLowerCase() ?? ''
    if (code.startsWith('zh')) return 'zh'
    if (code.startsWith('en')) return 'en'
  }
  return 'en'
}

/** 用户在菜单里选过就用选过的，否则跟随浏览器 */
function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    // 读不到存储就按浏览器
  }
  return browserLang()
}

let current: Lang = typeof window === 'undefined' ? 'zh' : initial()

export function lang(): Lang {
  return current
}

export const isEn = () => current === 'en'

export type { MessageKey }

/** 按当前语言取文案，{name} 用 params.name 替换 */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const text = (current === 'en' ? en : zh)[key]
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}

export function setLang(next: Lang) {
  if (next === current) return
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // 写不进去只影响下次打开
  }
  document.documentElement.lang = next === 'en' ? 'en' : 'zh-CN'
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, lang, () => 'zh')
}

/** 数字的千分位等按语言走 */
export function locale(): string {
  return current === 'en' ? 'en-US' : 'zh-CN'
}
