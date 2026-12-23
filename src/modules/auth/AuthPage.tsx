import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/services/auth/AuthProvider'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Field, Input } from '@/shared/ui/Field'
import { Button } from '@/shared/ui/Button'

export function AuthPage() {
  const { signIn, signUp, dataMode, session, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const returnTo = params.get('returnTo') || '/'

  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && session) {
      navigate(returnTo, { replace: true })
    }
  }, [authLoading, session, returnTo, navigate])

  if (dataMode === 'mock') {
    return (
      <div className="auth-layout">
        <div className="auth-card">
          <PageHeader
            title="Облако не настроено"
            subtitle="Задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY или VITE_DATA_MODE=mock для локального прототипа."
          />
          <Link to="/">
            <Button variant="secondary">На главную</Button>
          </Link>
        </div>
      </div>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'login') {
        const { error: message } = await signIn(email, password)
        if (message) {
          setError(message)
          return
        }
        navigate(returnTo, { replace: true })
        return
      }
      const { error: message, needsEmailConfirm } = await signUp(email, password)
      if (message) {
        setError(message)
        return
      }
      if (needsEmailConfirm) {
        setNotice('Проверьте почту для подтверждения аккаунта, затем войдите.')
        setMode('login')
        return
      }
      navigate(returnTo, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <PageHeader
          title={mode === 'login' ? 'Вход' : 'Регистрация'}
          subtitle="Войдите для синхронизации источников, фрагментов и заметок."
        />
        <form className="form-grid panel" onSubmit={(e) => void onSubmit(e)}>
          {notice ? (
            <p className="toast-inline" role="status">
              {notice}
            </p>
          ) : null}
          {error ? (
            <p className="reader-status reader-status--error" role="alert">
              {error}
            </p>
          ) : null}
          <Field label="Email">
            <Input
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Пароль">
            <Input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Button type="submit" block disabled={busy}>
            {busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            block
            disabled={busy}
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setNotice(null)
              setError(null)
            }}
          >
            {mode === 'login' ? 'Нужна регистрация?' : 'Уже есть аккаунт?'}
          </Button>
          <Link to="/" style={{ textAlign: 'center', fontSize: '0.875rem' }}>
            Продолжить без облака
          </Link>
        </form>
      </div>
    </div>
  )
}

export function authReturnPath(pathname: string, search: string): string {
  return `${pathname}${search}`
}