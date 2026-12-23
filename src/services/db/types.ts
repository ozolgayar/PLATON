export type SourceType = 'book' | 'article' | 'publication' | 'other'

export type EntryType = 'excerpt' | 'note'

export type SourceFileType = 'pdf' | 'epub'

export interface Source {
  id: string
  title: string
  author?: string
  type: SourceType
  publicationYear?: number
  url?: string
  description?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
}

export interface SourceFile {
  id: string
  userId?: string
  sourceId: string
  name: string
  type: SourceFileType
  mimeType: string
  size: number
  objectUrl?: string
  createdAt: string
  updatedAt: string
}

export type EntryLocator =
  | {
      type: 'pdf'
      sourceFileId: string
      page?: number
      selectedText?: string
      ocr?: boolean
      manual?: boolean
    }
  | {
      type: 'epub'
      sourceFileId: string
      cfi?: string
      chapter?: string
      selectedText?: string
    }

export interface Tag {
  id: string
  name: string
  color?: string | null
  createdAt: string
  updatedAt: string
}

export interface Entry {
  id: string
  sourceId?: string | null
  type: EntryType
  title?: string | null
  content: string
  comment?: string | null
  page?: string | null
  position?: string | null
  locator?: EntryLocator
  tagIds: string[]
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
}

export interface EntryLink {
  id: string
  sourceEntryId: string
  targetEntryId: string
  relationType: string
  createdAt: string
}

export interface CreateSourceInput {
  title: string
  author?: string
  type: SourceType
  publicationYear?: number
  url?: string
  description?: string
}

export interface CreateEntryInput {
  type: EntryType
  sourceId?: string | null
  title?: string | null
  content: string
  comment?: string | null
  page?: string | null
  position?: string | null
  locator?: EntryLocator
  tagIds?: string[]
}

export interface CreateExcerptFromSelectionInput {
  sourceId: string
  content: string
  comment?: string | null
  page?: string | null
  position?: string | null
  locator: EntryLocator
  tagIds?: string[]
}

export interface UpdateEntryInput {
  sourceId?: string | null
  title?: string | null
  content?: string
  comment?: string | null
  page?: string | null
  position?: string | null
  locator?: EntryLocator
  tagIds?: string[]
}

export interface CreateTagInput {
  name: string
  color?: string | null
}