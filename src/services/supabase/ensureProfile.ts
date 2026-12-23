import type { User } from '@supabase/supabase-js'
import { getSupabaseClient } from './client'
import { formatSupabaseError } from './errors'

export async function ensureUserProfile(user: User): Promise<void> {
  const supabase = getSupabaseClient()
  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (selectError) {
    throw new Error(formatSupabaseError(selectError))
  }
  if (existing?.id) {
    return
  }

  const displayName =
    (user.user_metadata?.display_name as string | undefined)?.trim() ||
    user.email?.split('@')[0] ||
    'Читатель'

  const { error: insertError } = await supabase.from('profiles').insert({
    user_id: user.id,
    display_name: displayName,
  })

  if (insertError) {
    const code = insertError.code
    if (code === '23505') {
      return
    }
    throw new Error(formatSupabaseError(insertError))
  }
}