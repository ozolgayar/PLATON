export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function truncate(text: string, maxLength: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= maxLength) {
    return trimmed
  }
  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`
}

export function normalizeTagName(name: string): string {
  return name.trim().toLowerCase()
}

import type { SourceType } from '@/services/db/types'

export function sourceTypeLabel(type: SourceType): string {
  switch (type) {
    case 'book':
      return 'Книга'
    case 'article':
      return 'Статья'
    case 'publication':
      return 'Публикация'
    case 'other':
      return 'Другое'
    default: {
      const exhaustive: never = type
      return exhaustive
    }
  }
}