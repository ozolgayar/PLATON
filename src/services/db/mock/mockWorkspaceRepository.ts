import type { WorkspaceRepository } from '../repositories'
import type {
  CreateEntryInput,
  CreateExcerptFromSelectionInput,
  CreateSourceInput,
  CreateTagInput,
  SourceFile,
  UpdateEntryInput,
} from '../types'
import {
  addEntry,
  addSource,
  attachSourceFileRecord,
  createExcerptFromSelection,
  findOrCreateTag,
  getSourceFile,
  removeSourceFileRecord,
  softDeleteSourceRecord,
  softDeleteEntry,
  updateEntry,
  type WorkspaceSnapshot,
} from './workspaceStore'
import type { AttachFileResult } from './WorkspaceContext'
import {
  detectDocumentType,
  MAX_DOCUMENT_BYTES,
} from '@/modules/reader/reader-utils'
import { createId } from '@/shared/lib/id'

function revokeFileUrl(file: SourceFile | undefined): void {
  if (file?.objectUrl) {
    URL.revokeObjectURL(file.objectUrl)
  }
}

export function createMockWorkspaceRepository(
  getState: () => WorkspaceSnapshot,
  setState: (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => void,
): WorkspaceRepository {
  return {
    async load() {
      return getState()
    },

    async createSource(input: CreateSourceInput) {
      let sourceId = ''
      setState((prev) => {
        const next = addSource(prev, input)
        sourceId = next.sources[0]?.id ?? ''
        return next
      })
      return sourceId
    },

    async createEntry(input: CreateEntryInput) {
      let entryId = ''
      setState((prev) => {
        const next = addEntry(prev, input)
        entryId = next.entries[0]?.id ?? ''
        return next
      })
      return entryId
    },

    async patchEntry(entryId: string, input: UpdateEntryInput) {
      setState((prev) => updateEntry(prev, entryId, input))
    },

    async deleteEntry(entryId: string) {
      setState((prev) => softDeleteEntry(prev, entryId))
    },

    async createTag(input: CreateTagInput) {
      let tagId = ''
      setState((prev) => {
        const result = findOrCreateTag(prev, input)
        tagId = result.tag.id
        return result.state
      })
      return tagId
    },

    async ensureTagByName(name: string) {
      let tagId = ''
      setState((prev) => {
        const result = findOrCreateTag(prev, { name })
        tagId = result.tag.id
        return result.state
      })
      return tagId
    },

    async toggleEntryTag(entryId: string, tagId: string) {
      setState((prev) => {
        const entry = prev.entries.find((e) => e.id === entryId)
        if (!entry) {
          return prev
        }
        const has = entry.tagIds.includes(tagId)
        const tagIds = has
          ? entry.tagIds.filter((id) => id !== tagId)
          : [...entry.tagIds, tagId]
        return updateEntry(prev, entryId, { tagIds })
      })
    },

    async getSourceFileForSource(sourceId: string) {
      return getSourceFile(getState(), sourceId)
    },

    async attachSourceFile(sourceId: string, file: File): Promise<AttachFileResult> {
      const docType = detectDocumentType(file)
      if (!docType) {
        return { ok: false, error: 'Поддерживаются только файлы PDF и EPUB.' }
      }
      if (file.size > MAX_DOCUMENT_BYTES) {
        return {
          ok: false,
          error: `Файл слишком большой (макс. ${Math.round(MAX_DOCUMENT_BYTES / (1024 * 1024))} МБ).`,
        }
      }

      let result: AttachFileResult = { ok: false, error: 'Не удалось прикрепить файл.' }
      setState((prev) => {
        const existing = getSourceFile(prev, sourceId)
        revokeFileUrl(existing)
        const objectUrl = URL.createObjectURL(file)
        const now = new Date().toISOString()
        const record: SourceFile = {
          id: createId(),
          sourceId,
          name: file.name,
          type: docType,
          mimeType:
            file.type || (docType === 'pdf' ? 'application/pdf' : 'application/epub+zip'),
          size: file.size,
          objectUrl,
          createdAt: now,
          updatedAt: now,
        }
        result = { ok: true, file: record }
        return attachSourceFileRecord(prev, record)
      })
      return result
    },

    async removeSourceFile(sourceId: string) {
      setState((prev) => {
        revokeFileUrl(getSourceFile(prev, sourceId))
        return removeSourceFileRecord(prev, sourceId)
      })
    },

    async softDeleteSource(sourceId: string) {
      setState((prev) => softDeleteSourceRecord(prev, sourceId))
    },

    async createExcerptFromSelection(input: CreateExcerptFromSelectionInput) {
      let entryId = ''
      setState((prev) => {
        const next = createExcerptFromSelection(prev, input)
        entryId = next.entries[0]?.id ?? ''
        return next
      })
      return entryId
    },

    async createSignedUrlForSource(sourceId: string) {
      const file = getSourceFile(getState(), sourceId)
      return file?.objectUrl ?? null
    },
  }
}