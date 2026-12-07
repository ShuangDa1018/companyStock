import { Button, SearchField, Spinner } from '@heroui/react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SearchHit } from '../../shared/types'
import { useDebounced } from '../hooks/misc'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { optionsPath, usSymbolOf } from '../lib/markets'
import { readRecent } from '../lib/recent'

type Props = {
  size?: 'hero' | 'compact'
  /** 注册 “/” 与 ⌘K 快捷键聚焦（页面上只给一个实例开） */
  shortcut?: boolean
  /** company：选中后打开公司页；options：只列美股，选中后打开期权链 */
  target?: 'company' | 'options'
}

type Option = { secid: string; name: string; code: string; meta: string }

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

  const hits = (data?.hits ?? []).filter((hit) => !forOptions || hit.kind === 'US')
  let options: Option[] = query.trim()
    ? hits.map((hit) => ({
        secid: hit.secid,
        name: hit.name,
        code: hit.code,
        meta: `${hit.marketLabel} · ${hit.exchange}`,
      }))
    : recentOptions
  // 搜索接口不收录部分 ETF（如 SPY）；输入像代码时直接给出“打开期权链”
  const typed = query.trim().toUpperCase()
  if (forOptions && TICKER_RE.test(typed) && !options.some((option) => option.code === typed)) {
    options = [{ secid: `direct.${typed}`, name: typed, code: '', meta: '直接打开期权链' }, ...options]
  }
  const empty = !!query.trim() && !loading && !typing && !options.length
  const message = error || (empty ? (forOptions ? '只支持美股和美股 ETF，换个名称或代码试试' : '没有找到股票，换个名称或代码试试') : '')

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
    if (!forOptions) return navigate(`/c/${option.secid}`)
    const symbol = option.secid.startsWith('direct.') ? option.name : usSymbolOf(option.secid)
    if (symbol) navigate(optionsPath.chain(symbol))
  }

  function onFocus() {
    setRecentOptions(
      readRecent()
        .filter((item) => !forOptions || usSymbolOf(item.secid))
        .map((item) => ({ secid: item.secid, name: item.name, code: item.code, meta: `最近 · ${item.exchange}` })),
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
          aria-label={forOptions ? '搜索美股期权' : '搜索公司'}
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
              placeholder={forOptions ? (compact ? '换一只：苹果、NVDA、SPY' : '苹果、NVDA、SPY…') : compact ? '搜索公司或代码' : '贵州茅台、腾讯、苹果或 AAPL'}
              onFocus={onFocus}
              onKeyDown={onKeyDown}
              autoComplete="off"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
              className={compact ? 'text-sm' : 'text-base'}
            />
            {loading || typing ? <Spinner size="sm" className="mr-2" /> : <SearchField.ClearButton />}
          </SearchField.Group>
        </SearchField>
        {!compact ? (
          <Button type="submit" size="lg">
            {forOptions ? '看期权链' : '检索'}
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
            <p className="m-0 px-3 pt-2.5 pb-1 text-[11px] tracking-wider text-muted">最近读过</p>
          ) : null}
          {options.map((option, index) => (
            <button
              type="button"
              key={option.secid}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={[
                'flex w-full items-center justify-between gap-3 border-0 px-3 py-2.5 text-left transition-colors',
                index === active ? 'bg-surface-secondary' : 'bg-transparent',
              ].join(' ')}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(option)}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-default text-xs font-semibold">
                  {option.name.slice(0, 1)}
                </span>
                <span className="min-w-0 truncate text-sm font-medium text-foreground">{option.name}</span>
                <span className="num shrink-0 text-xs text-muted">{option.code}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">{option.meta}</span>
            </button>
          ))}
          {!options.length && message ? <p className="m-0 px-3 py-3 text-sm text-muted">{message}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
