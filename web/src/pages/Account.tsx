import { Chip, Skeleton } from '@heroui/react'
import { useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Panel } from '../components/ui/Panel'
import { useDocumentTitle } from '../hooks/misc'
import { displayName, refreshAuth, useAuth, type User } from '../lib/auth'
import { t } from '../lib/i18n'
import { formatDate, isForever } from '../lib/membership'
import { InvitePanel, UpgradePanel } from './AccountBilling'


/** 还剩几天（向上取整，至少 1 天） */
function daysLeft(until?: string): number {
  if (!until) return 0
  return Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 86_400_000))
}

/**
 * 个人中心：账号资料 + 会员状态。会员由后台设置（admin/），到期自动失效。
 * 进来时重新问一次 /api/auth/me，后台刚改过会员也能马上看到。
 */
export default function AccountPage() {
  useDocumentTitle(t('account.title'))
  const { loading, user } = useAuth()
  useEffect(() => {
    void refreshAuth()
  }, [])

  if (loading) return <Skeleton className="mx-auto h-64 max-w-2xl rounded-xl" />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent('/account')}`} replace />

  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <header className="flex items-center gap-4">
        <span
          className={`grid size-14 shrink-0 place-items-center rounded-full bg-accent text-2xl font-semibold text-accent-foreground uppercase ${user.member ? 'avatar-member' : ''}`}
        >
          {displayName(user).slice(0, 1)}
        </span>
        <div className="min-w-0">
          <h1 className="m-0 truncate text-2xl font-semibold tracking-tight">{displayName(user)}</h1>
          <p className="m-0 mt-1 truncate text-sm text-muted">{user.email}</p>
        </div>
        {user.member ? (
          <Chip className="ml-auto" color="warning" variant="soft">
            {t('account.memberBadge')}
          </Chip>
        ) : null}
      </header>

      <Membership user={user} />
      <UpgradePanel user={user} />
      <InvitePanel />

      <Panel title={t('account.profile')}>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
          <dt className="text-muted">{t('account.email')}</dt>
          <dd className="m-0 truncate">{user.email}</dd>
          <dt className="text-muted">{t('account.name')}</dt>
          <dd className="m-0">{user.name || <span className="text-muted">{t('account.noName')}</span>}</dd>
          <dt className="text-muted">{t('account.signIn')}</dt>
          <dd className="m-0">{user.hasGoogle ? t('account.signInGoogle') : t('account.signInPassword')}</dd>
          <dt className="text-muted">{t('account.joined')}</dt>
          <dd className="m-0">{formatDate(user.createdAt)}</dd>
        </dl>
      </Panel>
    </article>
  )
}

function Membership({ user }: { user: User }) {
  const forever = isForever(user.memberUntil)
  const expired = !user.member && Boolean(user.memberUntil)
  const left = user.member && !forever ? daysLeft(user.memberUntil) : 0
  const benefits = [t('account.benefit.score'), t('account.benefit.ranking'), t('account.benefit.industry'), t('account.benefit.picks'), t('account.benefit.more')]

  return (
    <section
      className={`panel overflow-hidden p-5 ${user.member ? 'border-warning/50 bg-gradient-to-br from-warning/12 via-transparent to-transparent' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-lg font-semibold tracking-tight">{t('account.membership')}</h2>
          <p className="m-0 mt-1 text-sm">
            {user.member ? (
              forever ? (
                <span className="text-warning">{t('account.statusForever')}</span>
              ) : (
                <>
                  <span className="text-warning">{t('account.statusActive')}</span>
                  <span className="text-muted"> · {t('account.expiresOn', { date: formatDate(user.memberUntil) })}</span>
                </>
              )
            ) : expired ? (
              <span className="text-danger">{t('account.statusExpired', { date: formatDate(user.memberUntil) })}</span>
            ) : (
              <span className="text-muted">{t('account.statusNone')}</span>
            )}
          </p>
        </div>
        {user.member && !forever ? (
          <div className="text-right">
            <div className="num text-3xl leading-none font-semibold">{left}</div>
            <div className="mt-1 text-xs text-muted">{t('account.daysLeft')}</div>
          </div>
        ) : null}
      </div>

      {user.memberUntil ? (
        <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          <dt className="text-muted">{t('account.expiry')}</dt>
          <dd className={`num m-0 font-medium ${expired ? 'text-danger' : ''}`}>
            {forever ? t('account.noExpiry') : formatDate(user.memberUntil)}
          </dd>
        </dl>
      ) : null}

      {user.member && !forever && left <= 7 ? <p className="m-0 mt-3 text-sm text-warning">{t('account.expiringSoon')}</p> : null}

      <h3 className="m-0 mt-5 text-sm font-medium text-muted">{t('account.benefits')}</h3>
      <ul className="m-0 mt-2 grid list-none gap-2 p-0 text-sm sm:grid-cols-2">
        {benefits.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className={user.member ? 'text-success' : 'text-muted'} aria-hidden>
              {user.member ? '✓' : '·'}
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-separator pt-4">
        {user.member ? (
          <Link to="/rank" className="btn-glow px-5 py-2 text-sm">
            {t('account.goRanking')}
          </Link>
        ) : null}
        <p className="m-0 text-xs text-muted">{user.member ? t('account.renewHint') : t('account.joinHint')}</p>
      </div>
    </section>
  )
}
