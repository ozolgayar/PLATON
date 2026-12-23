import {
  initialEntries,
  initialLinks,
  initialSources,
  initialTags,
} from '@/data/mocks/initialData'
import { createId } from '@/shared/lib/id'
import { normalizeTagName } from '@/shared/lib/format'
import type {
  CreateEntryInput,
  CreateExcerptFromSelectionInput,
  CreateSourceInput,
  CreateTagInput,
  Entry,
  EntryLink,
  Source,
  SourceFile,
  Tag,
  UpdateEntryInput,
} from '@/services/db/types'

export interface WorkspaceSnapshot {
  sources: Source[]
  entries: Entry[]
  tags: Tag[]
  links: EntryLink[]
  sourceFiles: SourceFile[]
}

export function createInitialWorkspace(): WorkspaceSnapshot {
  return {
    sources: [...initialSources],
    entries: [...initialEntries],
    tags: [...initialTags],
    links: [...initialLinks],
    sourceFiles: [],
  }
}

export function createEmptyWorkspace(): WorkspaceSnapshot {
  return {
    sources: [],
    entries: [],
    tags: [],
    links: [],
    sourceFiles: [],
  }
}

function touchNow(): string {
  return new Date().toISOString()
}

export function addSource(
  state: WorkspaceSnapshot,
  input: CreateSourceInput,
): WorkspaceSnapshot {
  const now = touchNow()
  const source: Source = {
    id: createId(),
    title: input.title.trim(),
    author: input.author?.trim() || undefined,
    type: input.type,
    publicationYear: input.publicationYear,
    url: input.url?.trim() || undefined,
    description: input.description?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  }
  return { ...state, sources: [source, ...state.sources] }
}

export function addEntry(
  state: WorkspaceSnapshot,
  input: CreateEntryInput,
): WorkspaceSnapshot {
  const now = touchNow()
  const entry: Entry = {
    id: createId(),
    sourceId: input.sourceId ?? null,
    type: input.type,
    title: input.type === 'note' ? (input.title?.trim() ?? 'Без названия') : input.title,
    content: input.content.trim(),
    comment: input.comment?.trim() || null,
    page: input.page?.trim() || null,
    position: input.position?.trim() || null,
    locator: input.locator,
    tagIds: input.tagIds ?? [],
    createdAt: now,
    updatedAt: now,
  }
  return { ...state, entries: [entry, ...state.entries] }
}

export function getSourceFile(state: WorkspaceSnapshot, sourceId: string): SourceFile | undefined {
  return state.sourceFiles.find((f) => f.sourceId === sourceId)
}

export function attachSourceFileRecord(
  state: WorkspaceSnapshot,
  file: SourceFile,
): WorkspaceSnapshot {
  const rest = state.sourceFiles.filter((f) => f.sourceId !== file.sourceId)
  return { ...state, sourceFiles: [file, ...rest] }
}

export function removeSourceFileRecord(
  state: WorkspaceSnapshot,
  sourceId: string,
): WorkspaceSnapshot {
  return {
    ...state,
    sourceFiles: state.sourceFiles.filter((f) => f.sourceId !== sourceId),
  }
}

export function softDeleteSourceRecord(
  state: WorkspaceSnapshot,
  sourceId: string,
): WorkspaceSnapshot {
  const now = touchNow()
  return {
    ...state,
    sources: state.sources.map((s) =>
      s.id === sourceId ? { ...s, deletedAt: now, updatedAt: now } : s,
    ),
  }
}

export function createExcerptFromSelection(
  state: WorkspaceSnapshot,
  input: CreateExcerptFromSelectionInput,
): WorkspaceSnapshot {
  return addEntry(state, {
    type: 'excerpt',
    sourceId: input.sourceId,
    content: input.content,
    comment: input.comment,
    page: input.page,
    position: input.position,
    locator: input.locator,
    tagIds: input.tagIds,
  })
}

export function softDeleteEntry(state: WorkspaceSnapshot, entryId: string): WorkspaceSnapshot {
  const now = touchNow()
  const entries = state.entries.map((entry) => {
    if (entry.id !== entryId) {
      return entry
    }
    return { ...entry, deletedAt: now, updatedAt: now }
  })
  return { ...state, entries }
}

export function updateEntry(
  state: WorkspaceSnapshot,
  entryId: string,
  input: UpdateEntryInput,
): WorkspaceSnapshot {
  const entries = state.entries.map((entry) => {
    if (entry.id !== entryId) {
      return entry
    }
    return {
      ...entry,
      ...input,
      title: input.title !== undefined ? input.title : entry.title,
      content: input.content !== undefined ? input.content.trim() : entry.content,
      updatedAt: touchNow(),
    }
  })
  return { ...state, entries }
}

export function findOrCreateTag(
  state: WorkspaceSnapshot,
  input: CreateTagInput,
): { state: WorkspaceSnapshot; tag: Tag } {
  const normalized = normalizeTagName(input.name)
  const existing = state.tags.find((t) => normalizeTagName(t.name) === normalized)
  if (existing) {
    return { state, tag: existing }
  }
  const now = touchNow()
  const tag: Tag = {
    id: createId(),
    name: input.name.trim(),
    color: input.color ?? null,
    createdAt: now,
    updatedAt: now,
  }
  return {
    state: { ...state, tags: [...state.tags, tag] },
    tag,
  }
}

export function addTag(
  state: WorkspaceSnapshot,
  input: CreateTagInput,
): WorkspaceSnapshot {
  return findOrCreateTag(state, input).state
}

export function activeSources(state: WorkspaceSnapshot): Source[] {
  return state.sources.filter((s) => !s.deletedAt)
}

export function activeEntries(state: WorkspaceSnapshot): Entry[] {
  return state.entries.filter((e) => !e.deletedAt)
}

export function excerptCountBySource(state: WorkspaceSnapshot, sourceId: string): number {
  return activeEntries(state).filter(
    (e) => e.type === 'excerpt' && e.sourceId === sourceId,
  ).length
}

export function entriesForTag(state: WorkspaceSnapshot, tagId: string): Entry[] {
  return activeEntries(state).filter((e) => e.tagIds.includes(tagId))
}

export function backlinks(state: WorkspaceSnapshot, entryId: string): EntryLink[] {
  return state.links.filter((l) => l.targetEntryId === entryId)
}