export type DataMode = 'mock' | 'supabase'

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return Boolean(url && key)
}

export function getDataMode(): DataMode {
  const explicit = import.meta.env.VITE_DATA_MODE
  if (explicit === 'mock' || explicit === 'supabase') {
    return explicit
  }
  return isSupabaseConfigured() ? 'supabase' : 'mock'
}