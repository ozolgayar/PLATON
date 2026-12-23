import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getDataMode } from '@/services/supabase/env'
import { getSupabaseClient } from '@/services/supabase/client'
import { ensureUserProfile } from '@/services/supabase/ensureProfile'

interface AuthContextValue {
  dataMode: ReturnType<typeof getDataMode>
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsEmailConfirm: boolean }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const dataMode = getDataMode()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(dataMode === 'supabase')

  useEffect(() => {
    if (dataMode !== 'supabase') {
      setLoading(false)
      return
    }

    const supabase = getSupabaseClient()

    void supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session?.user) {
        try {
          await ensureUserProfile(data.session.user)
        } catch (err) {
          console.error('[auth] profile bootstrap', err)
        }
      }
      setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
      if (nextSession?.user) {
        void ensureUserProfile(nextSession.user).catch((err) => {
          console.error('[auth] profile bootstrap', err)
        })
      }
    })

    return () => {
      subscription.subscription.unsubscribe()
    }
  }, [dataMode])

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (dataMode !== 'supabase') {
        return { error: 'Вход доступен только в режиме Supabase.' }
      }
      const { data, error } = await getSupabaseClient().auth.signInWithPassword({
        email,
        password,
      })
      if (data.session) {
        setSession(data.session)
      }
      return { error: error?.message ?? null }
    },
    [dataMode],
  )

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (dataMode !== 'supabase') {
        return { error: 'Регистрация доступна только в режиме Supabase.', needsEmailConfirm: false }
      }
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        return { error: error.message, needsEmailConfirm: false }
      }

      if (data.session) {
        setSession(data.session)
        return { error: null, needsEmailConfirm: false }
      }

      // Email confirmation enabled in dashboard: no session until user confirms.
      const needsEmailConfirm = Boolean(data.user)
      if (needsEmailConfirm) {
        return { error: null, needsEmailConfirm: true }
      }

      // Rare fallback: try password sign-in (e.g. user already exists).
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInData.session) {
        setSession(signInData.session)
        return { error: null, needsEmailConfirm: false }
      }

      return {
        error: signInError?.message ?? 'Не удалось начать сессию после регистрации.',
        needsEmailConfirm: false,
      }
    },
    [dataMode],
  )

  const signOut = useCallback(async () => {
    if (dataMode === 'supabase') {
      await getSupabaseClient().auth.signOut()
    }
    setSession(null)
  }, [dataMode])

  const value = useMemo<AuthContextValue>(
    () => ({
      dataMode,
      user: session?.user ?? null,
      session,
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [dataMode, session, loading, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}