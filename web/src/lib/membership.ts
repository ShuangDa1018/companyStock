import { locale, t } from './i18n'

/** 永久会员在后端存成 2099-12-31 */
export const isForever = (until?: string) => Boolean(until && new Date(until).getUTCFullYear() >= 2099)

export function formatDate(value?: string): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' })
}

/** 买入评分（公司页评分卡、排行榜全榜、行业里的个股分数）只给有效会员和管理员看；后端同样把关 */
export function canSeeScores(user: { member: boolean; isAdmin?: boolean } | null | undefined): boolean {
  return Boolean(user && (user.member || user.isAdmin))
}

/**
 * 没权限时“解锁”按钮去哪：没登录去登录页（回来还是当前页），登录了去个人中心开通。
 * className：登录按钮用蓝色 btn-glow，开通会员用金色（会员同款）btn-glow btn-member
 */
export function unlockLink(user: unknown, next: string): { to: string; label: string; className: string; gift?: string } {
  return user
    ? { to: '/account', label: t('membership.unlock'), className: 'btn-glow btn-member' }
    : { to: `/login?next=${encodeURIComponent(next)}`, label: t('ranking.loginToUnlock'), className: 'btn-glow', gift: t('auth.signupGift') }
}

