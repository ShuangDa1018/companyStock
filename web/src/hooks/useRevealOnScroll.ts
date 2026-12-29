import { useEffect } from 'react'

const SELECTOR = '.animate-grow-x, .animate-grow-y'

/**
 * 数据条的生长动画等到滚进视口才播放（CSS 里没加 .seen 的先暂停在起点）。
 * 页面是懒加载、数据也是异步到的，所以用 MutationObserver 盯住新出现的条。
 */
export function useRevealOnScroll() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const root = document.documentElement
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('seen')
          io.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -40px 0px' },
    )
    const watch = (scope: ParentNode) => scope.querySelectorAll(`:is(${SELECTOR}):not(.seen)`).forEach((el) => io.observe(el))
    watch(document)
    const mo = new MutationObserver((records) => {
      for (const record of records)
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return
          if (node.matches(SELECTOR)) io.observe(node)
          watch(node)
        })
    })
    mo.observe(document.body, { childList: true, subtree: true })
    root.dataset.reveal = ''
    return () => {
      io.disconnect()
      mo.disconnect()
      delete root.dataset.reveal
    }
  }, [])
}
