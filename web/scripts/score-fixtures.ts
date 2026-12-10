/**
 * 用前端评分规则（src/lib/score.ts）给 backend/internal/market/testdata/score/companies.json 打分，
 * 写出 expected.json，供 Go 的 TestScoreParity 对照。运行：npm run score-fixtures
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Company } from '../shared/types'

// npm 脚本总在 web/ 下运行（打包后的文件在 node_modules/.cache，不能按脚本自身位置找）
const dir = resolve(process.cwd(), '../backend/internal/market/testdata/score')
const fixtures = JSON.parse(readFileSync(resolve(dir, 'companies.json'), 'utf8')) as {
  now: string
  companies: Company[]
}

// 固定“今天”：预期市盈率按当前月份选年份
const fixed = Date.parse(fixtures.now)
const RealDate = Date
class FixedDate extends RealDate {
  constructor(...args: unknown[]) {
    if (args.length) super(...(args as [string]))
    else super(fixed)
  }
  static now() {
    return fixed
  }
}
globalThis.Date = FixedDate as DateConstructor

const { FACTORS, scoreCompany } = await import('../src/lib/score')

const expected = fixtures.companies.map((company) => {
  const result = scoreCompany(company)
  return {
    secid: company.secid,
    score: result.score,
    factors: Object.fromEntries(FACTORS.map((f) => [f.id, result.factors.find((x) => x.id === f.id)?.score ?? null])),
  }
})

writeFileSync(resolve(dir, 'expected.json'), `${JSON.stringify(expected, null, 1)}\n`)
console.log(`expected.json: ${expected.length} companies`)
