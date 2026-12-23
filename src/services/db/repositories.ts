import type {
  CreateEntryInput,
  CreateExcerptFromSelectionInput,
  CreateSourceInput,
  CreateTagInput,
  SourceFile,
  UpdateEntryInput,
} from './types'
import type { WorkspaceSnapshot } from './mock/workspaceStore'
import type { AttachFileResult } from './mock/WorkspaceContext'

export interface WorkspaceRepository {
  load(): Promise<WorkspaceSnapshot>
  createSource(input: CreateSourceInput): Promise<string>
  createEntry(input: CreateEntryInput): Promise<string>
  patchEntry(entryId: string, input: UpdateEntryInput): Promise<void>
  deleteEntry(entryId: string): Promise<void>
  createTag(input: CreateTagInput): Promise<string>
  ensureTagByName(name: string): Promise<string>
  toggleEntryTag(entryId: string, tagId: string): Promise<void>
  getSourceFileForSource(sourceId: string): Promise<SourceFile | undefined>
  attachSourceFile(sourceId: string, file: File): Promise<AttachFileResult>
  removeSourceFile(sourceId: string): Promise<void>
  softDeleteSource(sourceId: string): Promise<void>
  createExcerptFromSelection(input: CreateExcerptFromSelectionInput): Promise<string>
  createSignedUrlForSource(sourceId: string): Promise<string | null>
}