import { Card, FieldError, Input, Label, Separator, TextField } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'
import { AuthError, authErrorText, googleLoginHref, login, register, resetPassword, safeNext, sendEmailCode, useAuth } from '../lib/auth'
import { t } from '../lib/i18n'

type Mode = 'login' | 'register' | 'reset'

/**
 * 登录 / 注册 / 重置密码（?mode=register|reset）：邮箱 + 密码；配置了 Google 时多一个 Google 登录按钮。
 * 后端开启邮箱验证（providers.email）时，注册和重置密码要先拿邮箱验证码。?next= 指定登录后回到哪页。
 */
export default function LoginPage() {
  const [params, setParams] = useSearchParams()
  const modeParam = params.get('mode')
  const mode: Mode = modeParam === 'register' || modeParam === 'reset' ? modeParam : 'login'
  const next = safeNext(params.get('next'))
  const navigate = useNavigate()
  const { user, providers } = useAuth()
  useDocumentTitle(mode === 'login' ? t('auth.login') : mode === 'register' ? t('auth.register') : t('auth.resetTitle'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // 邮箱验证码：输入值、重发倒计时（秒）、发送成功的提示
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [codeInfo, setCodeInfo] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // Google 回调失败时后端带着 ?error= 跳回来
  const [error, setError] = useState<string | null>(() => {
    const code = params.get('error')
    return code ? authErrorText(code) : null
  })

  // 已登录（包括刚登录成功）就回到原来的页面
  useEffect(() => {
    if (user) navigate(next, { replace: true })
  }, [user, next, navigate])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const switchMode = (to: Mode) => {
    setError(null)
    setCode('')
    setCodeInfo(null)
    const nextParams = new URLSearchParams(params)
    nextParams.delete('error')
    if (to === 'login') nextParams.delete('mode')
    else nextParams.set('mode', to)
    setParams(nextParams, { replace: true })
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      if (mode === 'login') await login(email, password)
      else if (mode === 'register') await register(email, password, name, code)
      else await resetPassword(email, code, password)
    } catch (err) {
      setError(err instanceof AuthError ? err.message : t('auth.error.server'))
    } finally {
      setPending(false)
    }
  }

  const onSendCode = async () => {
    setError(null)
    setCodeInfo(null)
    if (!email.trim()) {
      setError(t('auth.needEmailFirst'))
      return
    }
    setSending(true)
    try {
      const wait = await sendEmailCode(email, mode === 'reset' ? 'reset' : 'register')
      setCooldown(wait)
      setCodeInfo(t('auth.codeSent', { email: email.trim() }))
    } catch (err) {
      setError(err instanceof AuthError ? err.message : t('auth.error.server'))
    } finally {
      setSending(false)
    }
  }

  const isLogin = mode === 'login'
  const isReset = mode === 'reset'
  const needCode = isReset || (mode === 'register' && providers.email)

  return (
    <div className="mx-auto mt-4 grid max-w-4xl grid-cols-1 items-center gap-8 sm:mt-10 md:grid-cols-[1fr_minmax(0,24rem)] md:gap-12">
      {/* 左侧：为什么要登录（窄屏时放到表单下面） */}
      <section className="order-2 min-w-0 md:order-1">
        <p className="m-0 flex items-center gap-2 text-sm font-medium text-accent">
          <img src="/favicon.svg" alt="" width={22} height={22} />
          {t('brand.name')}
        </p>
        <h1 className="m-0 mt-2 text-2xl leading-snug font-semibold whitespace-pre-line sm:text-3xl">{t('auth.pitchTitle')}</h1>
        <ul className="m-0 mt-6 list-none space-y-4 p-0">
          {BENEFITS.map((key, i) => (
            <li key={key} className="flex gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-accent/12 text-sm text-accent" aria-hidden>
                {BENEFIT_ICONS[i]}
              </span>
              <span>
                <span className="block text-sm font-medium text-foreground">{t(`auth.benefit.${key}`)}</span>
                <span className="block text-xs leading-relaxed text-muted">{t(`auth.benefit.${key}Hint`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 右侧：表单卡片 */}
      <Card className="order-1 w-full min-w-0 p-1 md:order-2">
        <Card.Content className="space-y-5 p-5">
          {isReset ? (
            <div>
              <h2 className="m-0 text-lg font-semibold">{t('auth.resetTitle')}</h2>
              <p className="m-0 mt-1 text-sm text-muted">{t('auth.resetHint')}</p>
            </div>
          ) : (
          /* 登录 / 注册切换 */
          <div role="tablist" className="grid grid-cols-2 rounded-xl bg-default p-1 text-sm">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => mode !== m && switchMode(m)}
                className={`cursor-pointer rounded-lg border-0 py-2 font-medium transition-colors ${
                  mode === m ? 'bg-surface text-foreground shadow-sm' : 'bg-transparent text-muted hover:text-foreground'
                }`}
              >
                {t(m === 'login' ? 'auth.login' : 'auth.register')}
                {m === 'register' ? (
                  <span className="ml-1.5 rounded-full bg-warning/15 px-1.5 py-px align-[1px] text-[10px] font-medium text-warning" title={t('auth.signupGift')}>
                    {t('auth.signupGiftShort')}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          )}

          {providers.google && !isReset ? (
            <>
              <a
                href={googleLoginHref(next)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-default"
              >
                <GoogleIcon />
                {t('auth.continueWithGoogle')}
              </a>
              <div className="flex items-center gap-3 text-xs text-muted">
                <Separator className="flex-1" />
                {t('auth.orEmail')}
                <Separator className="flex-1" />
              </div>
            </>
          ) : null}

          <form className="space-y-3.5" onSubmit={onSubmit}>
            <TextField name="email" type="email" value={email} onChange={setEmail} isRequired autoComplete="email" fullWidth>
              <Label>{t('auth.email')}</Label>
              <Input placeholder="you@example.com" />
              <FieldError />
            </TextField>
            {needCode ? (
              <TextField name="code" value={code} onChange={setCode} isRequired autoComplete="one-time-code" fullWidth>
                <Label>{t('auth.code')}</Label>
                <div className="flex gap-2">
                  <Input className="min-w-0 flex-1" inputMode="numeric" maxLength={6} placeholder={t('auth.codePlaceholder')} />
                  <button
                    type="button"
                    onClick={onSendCode}
                    disabled={sending || cooldown > 0}
                    className="shrink-0 cursor-pointer rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-default disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cooldown > 0 ? t('auth.resendIn', { s: cooldown }) : t('auth.sendCode')}
                  </button>
                </div>
                <FieldError />
              </TextField>
            ) : null}
            {codeInfo ? <p className="m-0 text-xs leading-relaxed text-muted">{codeInfo}</p> : null}
            <TextField
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={setPassword}
              isRequired
              minLength={isLogin ? undefined : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              fullWidth
            >
              <div className="flex items-baseline justify-between">
                <Label>{isReset ? t('auth.newPassword') : t('auth.password')}</Label>
                {isLogin && providers.email ? (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="cursor-pointer border-0 bg-transparent p-0 text-xs text-link hover:underline"
                  >
                    {t('auth.forgotPassword')}
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <Input className="pr-11" placeholder={isLogin ? undefined : t('auth.passwordRule')} />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-muted transition-colors hover:text-foreground"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  <EyeIcon off={showPassword} />
                </button>
              </div>
              <FieldError />
            </TextField>
            {mode !== 'register' ? null : (
              <TextField name="name" value={name} onChange={setName} autoComplete="nickname" fullWidth>
                <Label>
                  {t('auth.name')} <span className="font-normal text-muted">（{t('auth.nameOptional')}）</span>
                </Label>
                <Input maxLength={40} />
              </TextField>
            )}

            {error ? (
              <p role="alert" className="m-0 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending}
              className="btn-glow mt-1 w-full cursor-pointer justify-center rounded-xl py-2.5 text-sm disabled:cursor-wait disabled:opacity-70"
            >
              {pending ? t('auth.pending') : isLogin ? t('auth.login') : isReset ? t('auth.resetCta') : t('auth.registerCta')}
            </button>
          </form>

          {isReset ? (
            <p className="m-0 text-center text-sm">
              <button type="button" onClick={() => switchMode('login')} className="cursor-pointer border-0 bg-transparent p-0 text-sm text-link hover:underline">
                {t('auth.backToLogin')}
              </button>
            </p>
          ) : (
          <p className="m-0 text-center text-sm text-muted">
            {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}
            <button
              type="button"
              onClick={() => switchMode(isLogin ? 'register' : 'login')}
              className="ml-1 cursor-pointer border-0 bg-transparent p-0 text-sm text-link hover:underline"
            >
              {isLogin ? t('auth.registerFree') : t('auth.login')}
            </button>
          </p>
          )}
        </Card.Content>
      </Card>
    </div>
  )
}

const BENEFITS = ['scores', 'ranking', 'invite'] as const
const BENEFIT_ICONS = ['◎', '↑', '+']

/** 显示密码：眼睛；已显示时：带斜线的眼睛（点了会隐藏） */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off ? <path d="M4 4l16 16" /> : null}
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
