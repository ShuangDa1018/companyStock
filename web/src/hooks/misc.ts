import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n'


export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    const site = t('brand.name')
    document.title = title ? `${title} · ${site}` : `${site} · ${t('misc.companyResearch')}`
  }, [title])
}

export function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** 页面内锚点导航高亮：返回当前位于视口上部的 section id。 */
export function useScrollSpy(ids: string[], offset = 140): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)
  const key = ids.join('|')
  useEffect(() => {
    const list = key ? key.split('|') : []
    if (!list.length) return
    let frame = 0
    const update = () => {
      frame = 0
      let current = list[0]
      for (const id of list) {
        const node = document.getElementById(id)
        if (node && node.getBoundingClientRect().top - offset <= 0) current = id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key, offset])
  return active
}

function cssPx(name: string): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0
}

/**
 * 比一屏高的吸顶侧栏：不在栏内另开滚动条，而是跟着页面滚。
 * 往下滚时侧栏随页面上移，直到底部贴住屏幕下沿；往上滚时随页面下移，直到顶部贴住导航条下沿。
 * 做法是每次滚动按位移量调整 sticky 的 top，并夹在 [屏高 - 栏高, 导航下沿] 之间。
 * 只在 media 匹配（宽屏两栏布局）时生效；窄屏侧栏不吸顶。
 */
export function useScrollingSticky<T extends HTMLElement>(media = '(min-width: 1024px)', gap = 20) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const query = window.matchMedia(media)
    let top = 0
    let lastY = window.scrollY
    const bounds = () => {
      const max = cssPx('--header-h') + cssPx('--subnav-h') + gap
      const min = Math.min(max, window.innerHeight - el.offsetHeight - gap)
      return { min, max }
    }
    const apply = () => {
      el.style.top = `${top}px`
    }
    const reset = () => {
      if (!query.matches) {
        el.style.top = ''
        return
      }
      const { min, max } = bounds()
      top = Math.min(max, Math.max(min, top || max))
      lastY = window.scrollY
      apply()
    }
    const onScroll = () => {
      if (!query.matches) return
      const y = window.scrollY
      const { min, max } = bounds()
      top = Math.min(max, Math.max(min, top - (y - lastY)))
      lastY = y
      apply()
    }
    reset()
    const observer = new ResizeObserver(reset)
    observer.observe(el)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', reset)
    query.addEventListener('change', reset)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', reset)
      query.removeEventListener('change', reset)
      el.style.top = ''
    }
  }, [media, gap])
  return ref
}
