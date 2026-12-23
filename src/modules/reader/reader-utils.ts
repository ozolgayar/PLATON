import type { SourceFileType } from '@/services/db/types'

export const MAX_DOCUMENT_BYTES = 80 * 1024 * 1024

const PDF_MIMES = new Set(['application/pdf'])
const EPUB_MIMES = new Set(['application/epub+zip', 'application/epub'])

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function detectDocumentType(file: File): SourceFileType | null {
  const name = file.name.toLowerCase()
  if (PDF_MIMES.has(file.type) || name.endsWith('.pdf')) {
    return 'pdf'
  }
  if (EPUB_MIMES.has(file.type) || name.endsWith('.epub')) {
    return 'epub'
  }
  return null
}

export function getSelectionText(): string {
  const text = window.getSelection()?.toString() ?? ''
  return text.replace(/\s+/g, ' ').trim()
}

export function sourceFileTypeLabel(type: SourceFileType): string {
  switch (type) {
    case 'pdf':
      return 'PDF'
    case 'epub':
      return 'EPUB'
    default: {
      const exhaustive: never = type
      return exhaustive
    }
  }
}