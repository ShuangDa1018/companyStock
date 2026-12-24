import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

// 换过键名：旧的 digao.theme 作废，所有人从默认深色重新开始
const KEY = 'wenpiao.theme'
const listeners = new Set<() => void>()

function read(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.remove('dark', 'light')
  root.classList.add(theme)
  root.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* 隐私模式下写不进去也无妨 */
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(subscribe, read, () => 'dark' as Theme)
  const toggle = useCallback(() => applyTheme(read() === 'dark' ? 'light' : 'dark'), [])
  return [theme, toggle]
}
