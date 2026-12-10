import { useSyncExternalStore } from 'react'
import type { MarketKind } from '../../shared/types'
import { t } from './i18n'

/**
 * 当前选中的市场：美股为主，A 股 + 港股合成“中国股”。
 * 决定首页、排行榜、行业页看哪个市场；公司详情页不受影响，任何股票都能搜到、打开。
 */
export type MarketId = 'us' | 'cn'

export const MARKETS: { id: MarketId; label: () => string; hint: () => string }[] = [
  { id: 'us', label: () => t('market.us'), hint: () => t('market.nasdaqNyse') },
  {
    id: 'cn',
    label: () => t('market.chinaHk'),
    hint: () => t('market.shanghaiShenzhenHongKong'),
  },
]

const KEY = 'wenpiao.market'
const DEFAULT: MarketId = 'us'
const listeners = new Set<() => void>()

function read(): MarketId {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'us' || value === 'cn' ? value : DEFAULT
  } catch {
    return DEFAULT
  }
}

export function setMarket(market: MarketId) {
  try {
    localStorage.setItem(KEY, market)
  } catch {
    // 隐私模式写不进去也不影响本次切换
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => event.key === KEY && listener()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useMarket(): MarketId {
  return useSyncExternalStore(subscribe, read, () => DEFAULT)
}

export function marketOfKind(kind: MarketKind): MarketId {
  return kind === 'US' ? 'us' : 'cn'
}
