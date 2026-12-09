import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { loadBars, loadCompany, loadQuotes, normalizeRange, parseSecid, searchCompanies } from './data'
import { loadInsight } from './insight'
import { loadEnglishNews, loadUsEnglish } from './english'
import { loadNews } from './news'
import { loadOptionChain, normalizeMonth, normalizeSymbol } from './options'

/** 参数不合法时抛出，返回 400 而不是 502。 */
class BadRequest extends Error {}

type Route = {
  /** 浏览器缓存秒数：短缓存让来回切页更快，又不会让行情过旧 */
  maxAge: number
  handle: (params: URLSearchParams) => Promise<unknown>
}

function requireSecid(params: URLSearchParams): string {
  const secid = params.get('secid') ?? ''
  if (!parseSecid(secid)) throw new BadRequest('代码格式不正确')
  return secid
}

const ROUTES: Record<string, Route> = {
  '/api/search': {
    maxAge: 60,
    handle: async (params) => ({ hits: await searchCompanies(params.get('q') ?? '') }),
  },
  '/api/quotes': {
    maxAge: 10,
    handle: async (params) => {
      const secids = (params.get('secids') ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      if (!secids.length) throw new BadRequest('缺少 secids')
      return { quotes: await loadQuotes(secids) }
    },
  },
  '/api/chart': {
    maxAge: 60,
    handle: async (params) => ({
      bars: await loadBars(requireSecid(params), normalizeRange(params.get('range'))),
    }),
  },
  '/api/company': {
    maxAge: 30,
    handle: async (params) => loadCompany(requireSecid(params)),
  },
  '/api/insight': {
    maxAge: 300,
    handle: async (params) => loadInsight(requireSecid(params)),
  },
  '/api/news': {
    maxAge: 120,
    handle: async (params) => {
      const secid = requireSecid(params)
      const us = parseSecid(secid)
      // 美股英文模式用 Nasdaq 新闻，其余用东方财富个股资讯
      if (params.get('lang') === 'en' && us?.kind === 'US') return { items: await loadEnglishNews(us.code) }
      return { items: await loadNews(secid) }
    },
  },
  '/api/english': {
    maxAge: 3600,
    handle: async (params) => {
      const id = parseSecid(requireSecid(params))
      if (id?.kind !== 'US') throw new BadRequest('英文资料只支持美股')
      return loadUsEnglish(id.code.replace(/_/g, '.'))
    },
  },
  '/api/options': {
    // 前端会定时刷新，不让浏览器缓存
    maxAge: 0,
    handle: async (params) => {
      const symbol = normalizeSymbol(params.get('symbol'))
      if (!symbol) throw new BadRequest('美股代码格式不正确')
      const month = params.get('month')
      if (month && !normalizeMonth(month)) throw new BadRequest('到期月份格式不正确')
      return loadOptionChain(symbol, normalizeMonth(month))
    },
  },
}

function send(res: ServerResponse, status: number, body: unknown, maxAge = 0) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', status === 200 && maxAge ? `private, max-age=${maxAge}` : 'no-store')
  res.end(JSON.stringify(body))
}

async function dispatch(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const route = ROUTES[url.pathname]
  if (!route) return send(res, 404, { error: '没有这个接口' })
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: '只支持 GET' })
  const started = Date.now()
  try {
    const body = await route.handle(url.searchParams)
    send(res, 200, body, route.maxAge)
  } catch (error) {
    const message = error instanceof Error ? error.message : '服务异常'
    send(res, error instanceof BadRequest ? 400 : 502, { error: message })
  } finally {
    const ms = Date.now() - started
    if (ms > 3000) console.warn(`[api] slow ${url.pathname}${url.search} ${ms}ms`)
  }
}

function middleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next()
    void dispatch(req, res)
  }
}

/** 把 /api/* 挂到 Vite 的 dev 与 preview 服务器上。 */
export function marketPlugin(): Plugin {
  const handler = middleware()
  return {
    name: 'market-research',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
