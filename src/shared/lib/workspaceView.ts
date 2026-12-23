import type { Entry, Source, Tag } from '@/services/db/types'
import {
  activeEntries,
  activeSources,
  entriesForTag,
  excerptCountBySource,
  type WorkspaceSnapshot,
} from '@/services/db/mock/workspaceStore'

export { activeEntries, activeSources, entriesForTag, excerptCountBySource }

export function sourceById(state: WorkspaceSnapshot, id: string): Source | undefined {
  return activeSources(state).find((s) => s.id === id)
}

export function entryById(state: WorkspaceSnapshot, id: string): Entry | undefined {
  return activeEntries(state).find((e) => e.id === id)
}

export function tagsForEntry(state: WorkspaceSnapshot, entry: Entry): Tag[] {
  return state.tags.filter((t) => entry.tagIds.includes(t.id))
}

export function tagById(state: WorkspaceSnapshot, id: string): Tag | undefined {
  return state.tags.find((t) => t.id === id)
}

export function searchWorkspace(state: WorkspaceSnapshot, query: string): {
  sources: Source[]
  entries: Entry[]
  tags: Tag[]
} {
  const q = query.trim().toLowerCase()
  if (!q) {
    return { sources: [], entries: [], tags: [] }
  }
  const sources = activeSources(state).filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      (s.author?.toLowerCase().includes(q) ?? false),
  )
  const entries = activeEntries(state).filter(
    (e) =>
      (e.title?.toLowerCase().includes(q) ?? false) ||
      e.content.toLowerCase().includes(q) ||
      (e.comment?.toLowerCase().includes(q) ?? false),
  )
  const tags = state.tags.filter((t) => t.name.toLowerCase().includes(q))
  return { sources, entries, tags }
}