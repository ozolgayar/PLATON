export const SOURCE_FILES_BUCKET = 'source-files'

export const SIGNED_URL_TTL_SECONDS = 3600

export function safeStorageFileName(originalName: string): string {
  const trimmed = originalName.trim() || 'document'
  const sanitized = trimmed.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/_+/g, '_')
  return sanitized.slice(0, 120)
}

export function buildSourceFileStoragePath(
  userId: string,
  sourceId: string,
  sourceFileId: string,
  originalFileName: string,
): string {
  return `${userId}/${sourceId}/${sourceFileId}-${safeStorageFileName(originalFileName)}`
}