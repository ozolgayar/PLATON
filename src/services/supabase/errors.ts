import type { PostgrestError } from '@supabase/supabase-js'

function isPostgrestError(err: unknown): err is PostgrestError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as PostgrestError).message === 'string'
  )
}

export function formatSupabaseError(err: unknown): string {
  if (isPostgrestError(err)) {
    const parts: string[] = [err.message]
    if (err.details) {
      parts.push(err.details)
    }
    if (err.hint) {
      parts.push(err.hint)
    }
    if (err.code) {
      parts.push(`Код: ${err.code}`)
    }
    if (import.meta.env.DEV) {
      console.error('[supabase]', err)
    }
    return humanizeSupabaseMessage(parts.join(' · '))
  }
  if (err instanceof Error) {
    if (import.meta.env.DEV) {
      console.error('[supabase]', err)
    }
    return err.message
  }
  return 'Неизвестная ошибка базы данных'
}

function humanizeSupabaseMessage(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('permission denied for table')) {
    return `Нет прав на таблицу в БД (не RLS). Примените миграцию 0005: GRANT для роли authenticated. ${raw}`
  }
  if (lower.includes('foreign key') && lower.includes('profiles')) {
    return `Нет профиля пользователя. Перезайдите в аккаунт или создайте строку в profiles. ${raw}`
  }
  if (lower.includes('row-level security') || lower.includes('violates row-level security')) {
    return `Отказ RLS: проверьте user_id и сессию. ${raw}`
  }
  if (lower.includes('jwt') || lower.includes('not authenticated')) {
    return `Нет активной сессии. Войдите снова. ${raw}`
  }
  return raw
}

export function toThrownSupabaseError(err: unknown): Error {
  return new Error(formatSupabaseError(err))
}