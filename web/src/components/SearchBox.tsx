import { Button, SearchField, Spinner } from '@heroui/react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SearchHit } from '../../shared/types'
import { useDebounced } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { optionsPath, usSymbolOf } from '../lib/markets'
import { useMarket, type MarketId } from '../lib/market'
import { readRecent } from '../lib/recent'
import { isEn, t } from '../lib/i18n'
import { exchangeName } from '../lib/english'
import { openCompany } from '../lib/openCompany'

type Props = {
  size?: 'hero' | 'compact'
  /** 注册 “/” 与 ⌘K 快捷键聚焦（页面上只给一个实例开） */
  shortcut?: boolean
  /** company：选中后打开公司页；options：只列美股，选中后打开期权链 */
  target?: 'company' | 'options'
}

type Option = { secid: string; name: string; code: string; meta: string }

const MARKET_EN: Record<SearchHit['kind'], string> = { A: 'China A', HK: 'Hong Kong', US: 'US' }

const rankOf = (kind: SearchHit['kind'], market: MarketId) => ((kind === 'US') === (market === 'us') ? 0 : 1)

const TICKER_RE = /^[A-Za-z][A-Za-z0-9.]{0,9}$/

export function SearchBox({ size = 'hero', shortcut = false, target = 'company' }: Props) {
  const forOptions = target === 'options'
  const navigate = useNavigate()
  const listId = useId()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [recentOptions, setRecentOptions] = useState<Option[]>([])

  const q = useDebounced(query.trim(), 220)
  const { data, error, loading } = useApi<{ hits: SearchHit[] }>(q ? api.search(q) : null)
  const typing = query.trim() !== q

  const market = useMarket()
  // 两个市场都能搜到，当前市场的结果排前面（稳定排序，保持接口原有的相关度顺序）
  const hits = (data?.hits ?? [])
    .filter((hit) => !forOptions || hit.kind === 'US')
    .sort((a, b) => rankOf(a.kind, market) - rankOf(b.kind, market))
  let options: Option[] = query.trim()
    ? hits.map((hit) => ({
        secid: hit.secid,
        name: isEn() ? (hit.nameEn ?? hit.name) : hit.name,
        code: hit.code,
        meta: isEn()
          ? `${MARKET_EN[hit.kind]} · ${exchangeName(hit.exchange)}`
          : `${hit.marketLabel} · ${hit.exchange}`,
      }))
    : recentOptions
  // 搜索接口不收录部分 ETF（如 SPY）；输入像代码时直接给出“打开期权链”
  const typed = query.trim().toUpperCase()
  if (forOptions && TICKER_RE.test(typed) && !options.some((option) => option.code === typed)) {
    options = [
      { secid: `direct.${typed}`, name: typed, code: '', meta: t('searchBox.openOptionChain') },
      ...options,
    ]
  }
  const empty = !!query.trim() && !loading && !typing && !options.length
  const message =
    error ||
    (empty
      ? forOptions
        ? t('searchBox.usStocksEtfsOnly')
        : t('searchBox.noMatchTryAnother')
      : '')

  useEffect(() => setActive(0), [q])

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [])

  useEffect(() => {
    if (!shortcut) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const editing = target?.closest('input, textarea, [contenteditable="true"]')
      if ((event.key === '/' && !editing) || (event.key === 'k' && (event.metaKey || event.ctrlKey))) {
        event.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut])

  function go(option: Option) {
    setOpen(false)
    setQuery('')
    input.current?.blur()
    if (!forOptions) return openCompany(`/c/${option.secid}`)
    const symbol = option.secid.startsWith('direct.') ? option.name : usSymbolOf(option.secid)
    if (symbol) navigate(optionsPath.chain(symbol))
  }

  function onFocus() {
    setRecentOptions(
      readRecent()
        .filter((item) => !forOptions || usSymbolOf(item.secid))
        .map((item) => ({
          secid: item.secid,
          name: item.name,
          code: item.code,
          meta: `${t('searchBox.recent')} · ${exchangeName(item.exchange)}`,
        })),
    )
    setOpen(true)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault()
      setOpen(true)
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Escape') {
      setOpen(false)
    } else if (event.key === 'Enter') {
      const option = options[active] ?? options[0]
      if (option) {
        event.preventDefault()
        go(option)
      }
    }
  }

  const compact = size === 'compact'
  const showList = open && (options.length > 0 || !!message)

  return (
    <div className={`relative ${compact ? 'w-full md:w-72' : 'w-full max-w-2xl'}`} ref={root}>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const option = options[active] ?? options[0]
          if (option) go(option)
        }}
      >
        <SearchField
          aria-label={forOptions ? t('searchBox.searchUsOptions') : t('searchBox.searchCompanies')}
          className="min-w-0 flex-1"
          value={query}
          onChange={(value) => {
            setQuery(value)
            setOpen(true)
          }}
          variant={compact ? 'secondary' : 'primary'}
        >
          <SearchField.Group className={compact ? 'h-9' : 'h-12'}>
            <SearchField.SearchIcon />
            <SearchField.Input
              ref={input}
              placeholder={
                forOptions
                  ? compact
                    ? t('searchBox.anotherTickerAaplNvda')
                    : t('searchBox.aaplNvdaSpy')
                  : compact
                    ? t('searchBox.searchCompanyOrTicker')
                    : market === 'us'
                      ? t('searchBox.appleNvdaTeslaOr')
                      : t('searchBox.moutaiTencentBydOr')
              }
              onFocus={onFocus}
              onKeyDown={onKeyDown}
              autoComplete="off"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
              className={compact ? 'text-sm' : 'text-base'}
            />
            {loading || typing ? (
              <Spinner size="sm" className="mr-2" />
            ) : shortcut && !query ? (
              // 快捷键提示：页面任意处按 / 或 ⌘K 聚焦搜索；有输入时换成清除按钮
              <kbd
                aria-hidden
                className="mr-2 hidden h-5 min-w-5 place-items-center rounded border border-foreground/20 px-1 font-sans text-[11px] leading-none text-muted lg:grid"
              >
                /
              </kbd>
            ) : (
              <SearchField.ClearButton />
            )}
          </SearchField.Group>
        </SearchField>
        {!compact ? (
          <Button type="submit" size="lg">
            {forOptions ? t('searchBox.viewChain') : t('searchBox.search')}
          </Button>
        ) : null}
      </form>

      {showList ? (
        <div
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-border bg-overlay shadow-xl"
          id={listId}
          role="listbox"
        >
          {!query.trim() && options.length ? (
            <p className="m-0 px-4 pt-2.5 pb-1 text-[11px] tracking-wider text-muted">
              {t('searchBox.recentlyViewed')}
            </p>
          ) : null}
          <div className="p-1.5 pt-0.5">
            {options.map((option, index) => {
              // 键盘上下键和鼠标悬停共用同一个高亮（active）。
              // 浮层底色 overlay 和 surface-secondary 在深色下同色，高亮用 default 才看得出
              const on = index === active
              return (
                <button
                  type="button"
                  key={option.secid}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={on}
                  className={[
                    'group flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-0 px-2.5 py-2 text-left',
                    'transition-colors duration-150',
                    on ? 'bg-default' : 'bg-transparent',
                  ].join(' ')}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(option)}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={[
                        'grid size-7 shrink-0 place-items-center rounded-md text-xs font-semibold transition-colors duration-150',
                        on ? 'bg-accent text-white' : 'bg-default text-foreground',
                      ].join(' ')}
                    >
                      {option.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0 truncate text-sm font-medium text-foreground">{option.name}</span>
                    <span className="num shrink-0 text-xs text-muted">{option.code}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted">
                    {option.meta}
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden
                      className={[
                        'transition-all duration-150',
                        on ? 'translate-x-0 text-foreground opacity-100' : '-translate-x-1 opacity-0',
                      ].join(' ')}
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </span>
                </button>
              )
            })}
          </div>
          {!options.length && message ? <p className="m-0 px-3 py-3 text-sm text-muted">{message}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
