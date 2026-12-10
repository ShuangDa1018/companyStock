import { Button, Card, FieldError, Input, Label, Separator, TextField } from '@heroui/react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'
import { AuthError, authErrorText, googleLoginHref, login, register, safeNext, useAuth } from '../lib/auth'
import { t } from '../lib/i18n'

type Mode = 'login' | 'register'

/** 登录 / 注册：邮箱 + 密码；配置了 Google 时多一个 Google 登录按钮。?next= 指定登录后回到哪页。 */
export default function LoginPage() {
  const [params, setParams] = useSearchParams()
  const mode: Mode = params.get('mode') === 'register' ? 'register' : 'login'
  const next = safeNext(params.get('next'))
  const navigate = useNavigate()
  const { user, providers } = useAuth()
  useDocumentTitle(mode === 'login' ? t('auth.login') : t('auth.register'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)
  // Google 回调失败时后端带着 ?error= 跳回来
  const [error, setError] = useState<string | null>(() => {
    const code = params.get('error')
    return code ? authErrorText(code) : null
  })

  // 已登录（包括刚登录成功）就回到原来的页面
  useEffect(() => {
    if (user) navigate(next, { replace: true })
  }, [user, next, navigate])

  const switchMode = (to: Mode) => {
    setError(null)
    const nextParams = new URLSearchParams(params)
    nextParams.delete('error')
    if (to === 'register') nextParams.set('mode', 'register')
    else nextParams.delete('mode')
    setParams(nextParams, { replace: true })
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      if (mode === 'login') await login(email, password)
      else await register(email, password, name)
    } catch (err) {
      setError(err instanceof AuthError ? err.message : t('auth.error.server'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-sm sm:mt-12">
      <Card>
        <Card.Header>
          <Card.Title className="text-2xl">{mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccount')}</Card.Title>
          <Card.Description>{mode === 'login' ? t('auth.loginHint') : t('auth.registerHint')}</Card.Description>
        </Card.Header>
        <Card.Content className="space-y-4">
          {providers.google ? (
            <>
              <a
                href={googleLoginHref(next)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-default"
              >
                <GoogleIcon />
                {t('auth.continueWithGoogle')}
              </a>
              <div className="flex items-center gap-3 text-xs text-muted">
                <Separator className="flex-1" />
                {t('auth.or')}
                <Separator className="flex-1" />
              </div>
            </>
          ) : null}

          <form className="space-y-3" onSubmit={onSubmit}>
            {mode === 'register' ? (
              <TextField name="name" value={name} onChange={setName} autoComplete="nickname" fullWidth>
                <Label>{t('auth.name')}</Label>
                <Input placeholder={t('auth.nameOptional')} maxLength={40} />
              </TextField>
            ) : null}
            <TextField
              name="email"
              type="email"
              value={email}
              onChange={setEmail}
              isRequired
              autoComplete="email"
              fullWidth
            >
              <Label>{t('auth.email')}</Label>
              <Input placeholder="you@example.com" />
              <FieldError />
            </TextField>
            <TextField
              name="password"
              type="password"
              value={password}
              onChange={setPassword}
              isRequired
              minLength={mode === 'register' ? 8 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              fullWidth
            >
              <Label>{t('auth.password')}</Label>
              <Input placeholder={mode === 'register' ? t('auth.passwordRule') : undefined} />
              <FieldError />
            </TextField>

            {error ? (
              <p role="alert" className="m-0 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}

            <Button type="submit" fullWidth isPending={pending} isDisabled={pending}>
              {mode === 'login' ? t('auth.login') : t('auth.register')}
            </Button>
          </form>
        </Card.Content>
        <Card.Footer className="justify-center text-sm text-muted">
          {mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}
          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            className="ml-1 cursor-pointer border-0 bg-transparent p-0 text-sm text-link hover:underline"
          >
            {mode === 'login' ? t('auth.register') : t('auth.login')}
          </button>
        </Card.Footer>
      </Card>
    </div>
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
