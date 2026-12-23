export type DataMode = 'mock' | 'supabase'

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return Boolean(url && key)
}

export function getDataMode(): DataMode {
  const explicit = import.meta.env.VITE_DATA_MODE
  if (explicit === 'mock') {
    return 'mock'
  }
  if (explicit === 'supabase') {
    return isSupabaseConfigured() ? 'supabase' : 'mock'
  }
  return isSupabaseConfigured() ? 'supabase' : 'mock'
}

/** True when CI/build asked for Supabase but keys were not injected at build time. */
export function isSupabaseModeRequestedButMissingEnv(): boolean {
  return import.meta.env.VITE_DATA_MODE === 'supabase' && !isSupabaseConfigured()
}