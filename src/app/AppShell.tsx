import { useState, type FormEvent } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { mainNav, secondaryNav } from './navConfig'
import { NavLinkItem } from './NavLinkItem'
import { Input } from '@/shared/ui/Field'
import { useAuth } from '@/services/auth/AuthProvider'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { isSupabaseModeRequestedButMissingEnv } from '@/services/supabase/env'
import { Button } from '@/shared/ui/Button'

function NavList() {
  const { user, signOut, dataMode } = useAuth()
  const navigate = useNavigate()
  const guestLabel = dataMode === 'supabase' ? 'Гость' : 'Локальный режим'

  return (
    <nav className="sidebar-nav" aria-label="Боковая навигация">
      <p className="sidebar-nav__brand">PLATON</p>
      <div className="sidebar-nav__main">
        {mainNav.map((item) => (
          <NavLinkItem key={item.to} to={item.to} label={item.label} layout="side" />
        ))}
        <hr className="sidebar-nav__divider" />
        {secondaryNav.map((item) => (
          <NavLinkItem key={item.to} to={item.to} label={item.label} layout="side" />
        ))}
      </div>
      <div className="sidebar-account">
        {user ? (
          <>
            <p className="sidebar-account__email" title={user.email ?? undefined}>
              {user.email}
            </p>
            <Button
              type="button"
              variant="secondary"
              block
              className="sidebar-account__logout"
              onClick={() => void signOut()}
            >
              Выйти
            </Button>
          </>
        ) : (
          <>
            <p className="sidebar-account__email">{guestLabel}</p>
            <Button
              type="button"
              variant="secondary"
              block
              className="sidebar-account__logout"
              onClick={() => navigate('/auth')}
            >
              Войти
            </Button>
          </>
        )}
      </div>
    </nav>
  )
}

function CloudSyncBanner() {
  const { cloudRequiresAuth } = useWorkspace()
  if (isSupabaseModeRequestedButMissingEnv()) {
    return (
      <div className="panel" role="alert">
        <p className="card__body" style={{ margin: 0, fontSize: '0.875rem' }}>
          Облако не подключено в этой сборке. Добавьте{' '}
          <code>VITE_SUPABASE_URL</code> и <code>VITE_SUPABASE_ANON_KEY</code> в GitHub:
          Settings → Secrets and variables → Actions → <strong>Repository</strong> variables
          (или Secrets), затем заново запустите workflow Deploy. Сейчас демо без синхронизации.
        </p>
      </div>
    )
  }
  if (!cloudRequiresAuth) {
    return null
  }
  return (
    <div
      className="panel"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--space-3)',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <p className="card__body" style={{ margin: 0, fontSize: '0.875rem' }}>
        Войдите для синхронизации и хранения данных в облаке.
      </p>
      <Link to="/auth">
        <Button type="button" variant="secondary">
          Войти
        </Button>
      </Link>
    </div>
  )
}

function ShellStatus() {
  const { workspaceLoading, workspaceError } = useWorkspace()
  return (
    <div className="app-container shell__status">
      <CloudSyncBanner />
      {workspaceLoading ? (
        <p className="reader-hint" role="status">
          Загрузка данных…
        </p>
      ) : null}
      {workspaceError ? (
        <p className="reader-status reader-status--error" role="alert">
          {workspaceError}
        </p>
      ) : null}
    </div>
  )
}

export function AppShell() {
  const [headerQuery, setHeaderQuery] = useState('')
  const navigate = useNavigate()

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    const q = headerQuery.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
  }

  return (
    <div className="shell">
      <aside className="shell__sidebar">
        <NavList />
      </aside>

      <div className="shell__main">
        <header className="shell__header">
          <div className="app-container">
            <form onSubmit={submitSearch} className="shell__search-form">
              <Input
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Поиск…"
                aria-label="Поиск"
              />
            </form>
          </div>
        </header>

        <main className="shell__content">
          <ShellStatus />
          <Outlet />
        </main>

        <nav className="shell__bottom-nav" aria-label="Основная навигация">
          {mainNav.map((item) => (
            <NavLinkItem key={item.to} to={item.to} label={item.short} layout="bottom" />
          ))}
        </nav>
      </div>
    </div>
  )
}