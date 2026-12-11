// 与后端 /api/admin/* 的返回一致：backend/internal/auth/admin.go、backend/internal/market/admin.go

export type DayCount = { date: string; count: number }

export type UserStats = {
  total: number
  new7: number
  new30: number
  active7: number
  online: number
  disabled: number
  google: number
  members: number
  daily: DayCount[]
}

export type RankJob = {
  market: 'us' | 'cn'
  asOf: string
  updatedAt: string
  items: number
  failed: number
  pool: number
  outdated: boolean
  due: string
  nextRun: string
  building?: { done: number; total: number }
  queued: boolean
  off: boolean
}

export type Overview = { users: UserStats; ranking: RankJob[] }

export type AdminUser = {
  id: number
  email: string
  name: string
  hasPassword: boolean
  hasGoogle: boolean
  disabled: boolean
  isAdmin: boolean
  createdAt: string
  lastLogin: string | null
  sessions: number
  /** 会员到期时间，可能已过期；null 表示从没开过 */
  memberUntil: string | null
  /** 现在是否有效会员 */
  member: boolean
}

export type UserPage = { items: AdminUser[]; total: number }

export type QualityProblem = { field: string; value: number | null; rule: string }

export type QualityItem = {
  secid: string
  code: string
  name: string
  nameEn: string
  sector: string
  marketCap: number | null
  score: number | null
  problems: QualityProblem[]
}

export type QualityReport = {
  market: string
  asOf: string
  total: number
  failed: number
  coverage: { field: string; have: number }[]
  items: QualityItem[]
}

export type OrderStatus = 'pending' | 'paid' | 'expired'

export type AdminOrder = {
  id: number
  userId: number
  email: string
  plan: 'month' | 'year'
  amount: string
  status: OrderStatus
  txHash?: string
  createdAt: string
  expiresAt: string
  paidAt?: string
  /** chain = 链上自动确认，否则是确认的管理员邮箱 */
  confirmedBy?: string
}

export type OrderPage = {
  items: AdminOrder[]
  total: number
  paid: number
  revenue: string
  pending: number
}
