import type {
  Entry,
  EntryLink,
  EntryLocator,
  Source,
  SourceFile,
  SourceFileType,
  SourceType,
  Tag,
} from '../types'

export interface DbSourceRow {
  id: string
  user_id: string
  title: string
  author: string | null
  type: SourceType
  publication_year: number | null
  url: string | null
  description: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface DbEntryRow {
  id: string
  user_id: string
  source_id: string | null
  type: 'excerpt' | 'note'
  title: string | null
  content: string
  comment: string | null
  page: string | null
  position: string | null
  locator: EntryLocator | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface DbTagRow {
  id: string
  user_id: string
  name: string
  color: string | null
  created_at: string
  updated_at: string
}

export interface DbEntryTagRow {
  entry_id: string
  tag_id: string
}

export interface DbEntryLinkRow {
  id: string
  user_id: string
  source_entry_id: string
  target_entry_id: string
  relation_type: string
  created_at: string
}

export interface DbSourceFileRow {
  id: string
  user_id: string
  source_id: string
  storage_bucket: string
  storage_path: string
  original_file_name: string
  mime_type: string
  file_size: number | null
  file_type: SourceFileType | 'other'
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export function mapSource(row: DbSourceRow): Source {
  return {
    id: row.id,
    title: row.title,
    author: row.author ?? undefined,
    type: row.type,
    publicationYear: row.publication_year ?? undefined,
    url: row.url ?? undefined,
    description: row.description ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  }
}

export function mapTag(row: DbTagRow): Tag {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapEntry(row: DbEntryRow, tagIds: string[]): Entry {
  return {
    id: row.id,
    sourceId: row.source_id,
    type: row.type,
    title: row.title,
    content: row.content,
    comment: row.comment,
    page: row.page,
    position: row.position,
    locator: row.locator ?? undefined,
    tagIds,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  }
}

export function mapEntryLink(row: DbEntryLinkRow): EntryLink {
  return {
    id: row.id,
    sourceEntryId: row.source_entry_id,
    targetEntryId: row.target_entry_id,
    relationType: row.relation_type,
    createdAt: row.created_at,
  }
}

export function mapSourceFile(row: DbSourceFileRow, objectUrl?: string): SourceFile {
  const type: SourceFileType =
    row.file_type === 'pdf' || row.file_type === 'epub' ? row.file_type : 'pdf'
  return {
    id: row.id,
    userId: row.user_id,
    sourceId: row.source_id,
    name: row.original_file_name,
    type,
    mimeType: row.mime_type,
    size: row.file_size ?? 0,
    objectUrl,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}