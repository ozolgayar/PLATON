import type { SupabaseClient } from '@supabase/supabase-js'
import {
  detectDocumentType,
  MAX_DOCUMENT_BYTES,
} from '@/modules/reader/reader-utils'
import { getSupabaseClient } from '@/services/supabase/client'
import {
  buildSourceFileStoragePath,
  SOURCE_FILES_BUCKET,
  SIGNED_URL_TTL_SECONDS,
} from '@/services/supabase/storagePaths'
import type { WorkspaceRepository } from '../repositories'
import type {
  CreateEntryInput,
  CreateExcerptFromSelectionInput,
  CreateSourceInput,
  CreateTagInput,
  SourceFile,
  UpdateEntryInput,
} from '../types'
import type { AttachFileResult } from '../mock/WorkspaceContext'
import type { WorkspaceSnapshot } from '../mock/workspaceStore'
import {
  mapEntry,
  mapEntryLink,
  mapSource,
  mapSourceFile,
  mapTag,
  type DbEntryRow,
  type DbEntryTagRow,
  type DbSourceFileRow,
} from './mappers'
import { toThrownSupabaseError } from '@/services/supabase/errors'

function tagIdsByEntry(rows: DbEntryTagRow[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const row of rows) {
    const list = map.get(row.entry_id) ?? []
    list.push(row.tag_id)
    map.set(row.entry_id, list)
  }
  return map
}

async function syncEntryTags(
  supabase: SupabaseClient,
  entryId: string,
  tagIds: string[],
): Promise<void> {
  const { error: deleteError } = await supabase.from('entry_tags').delete().eq('entry_id', entryId)
  if (deleteError) {
    throw deleteError
  }
  if (tagIds.length === 0) {
    return
  }
  const { error: insertError } = await supabase
    .from('entry_tags')
    .insert(tagIds.map((tagId) => ({ entry_id: entryId, tag_id: tagId })))
  if (insertError) {
    throw insertError
  }
}

export class SupabaseWorkspaceRepository implements WorkspaceRepository {
  private readonly userId: string

  constructor(userId: string) {
    this.userId = userId
  }

  private client(): SupabaseClient {
    return getSupabaseClient()
  }

  async load(): Promise<WorkspaceSnapshot> {
    const supabase = this.client()
    const [sourcesRes, entriesRes, tagsRes, linksRes, filesRes, entryTagsRes] =
      await Promise.all([
        supabase.from('sources').select('*').is('deleted_at', null).order('created_at', { ascending: false }),
        supabase.from('entries').select('*').is('deleted_at', null).order('updated_at', { ascending: false }),
        supabase.from('tags').select('*').order('name'),
        supabase.from('entry_links').select('*').order('created_at', { ascending: false }),
        supabase
          .from('source_files')
          .select('*')
          .is('deleted_at', null)
          .order('created_at', { ascending: false }),
        supabase.from('entry_tags').select('entry_id, tag_id'),
      ])

    if (sourcesRes.error) {
      throw sourcesRes.error
    }
    if (entriesRes.error) {
      throw entriesRes.error
    }
    if (tagsRes.error) {
      throw tagsRes.error
    }
    if (linksRes.error) {
      throw linksRes.error
    }
    if (filesRes.error) {
      throw filesRes.error
    }
    if (entryTagsRes.error) {
      throw entryTagsRes.error
    }

    const tagMap = tagIdsByEntry(entryTagsRes.data as DbEntryTagRow[])
    const entries = (entriesRes.data as DbEntryRow[]).map((row) =>
      mapEntry(row, tagMap.get(row.id) ?? []),
    )

    return {
      sources: sourcesRes.data.map(mapSource),
      entries,
      tags: tagsRes.data.map(mapTag),
      links: linksRes.data.map(mapEntryLink),
      sourceFiles: (filesRes.data as DbSourceFileRow[]).map((row) => mapSourceFile(row)),
    }
  }

  async createSource(input: CreateSourceInput): Promise<string> {
    if (!this.userId) {
      throw new Error('Нет user_id: войдите в аккаунт.')
    }
    const { data, error } = await this.client()
      .from('sources')
      .insert({
        user_id: this.userId,
        title: input.title.trim(),
        author: input.author?.trim() || null,
        type: input.type,
        publication_year: input.publicationYear ?? null,
        url: input.url?.trim() || null,
        description: input.description?.trim() || null,
      })
      .select('id')
      .single()
    if (error) {
      throw toThrownSupabaseError(error)
    }
    if (!data?.id) {
      throw new Error('Источник не создан (пустой ответ). Проверьте RLS и права authenticated.')
    }
    return data.id as string
  }

  async createEntry(input: CreateEntryInput): Promise<string> {
    const { data, error } = await this.client()
      .from('entries')
      .insert({
        user_id: this.userId,
        source_id: input.sourceId ?? null,
        type: input.type,
        title: input.type === 'note' ? (input.title?.trim() ?? 'Без названия') : input.title ?? null,
        content: input.content.trim(),
        comment: input.comment?.trim() || null,
        page: input.page?.trim() || null,
        position: input.position?.trim() || null,
        locator: input.locator ?? null,
      })
      .select('id')
      .single()
    if (error || !data) {
      throw error ?? new Error('Не удалось создать запись')
    }
    const entryId = data.id as string
  if (input.tagIds?.length) {
      await syncEntryTags(this.client(), entryId, input.tagIds)
    }
    return entryId
  }

  async patchEntry(entryId: string, input: UpdateEntryInput): Promise<void> {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (input.sourceId !== undefined) {
      patch.source_id = input.sourceId
    }
    if (input.title !== undefined) {
      patch.title = input.title
    }
    if (input.content !== undefined) {
      patch.content = input.content.trim()
    }
    if (input.comment !== undefined) {
      patch.comment = input.comment?.trim() || null
    }
    if (input.page !== undefined) {
      patch.page = input.page?.trim() || null
    }
    if (input.position !== undefined) {
      patch.position = input.position?.trim() || null
    }
    if (input.locator !== undefined) {
      patch.locator = input.locator
    }

    const { error } = await this.client().from('entries').update(patch).eq('id', entryId)
    if (error) {
      throw error
    }
    if (input.tagIds !== undefined) {
      await syncEntryTags(this.client(), entryId, input.tagIds)
    }
  }

  async deleteEntry(entryId: string): Promise<void> {
    const { error } = await this.client()
      .from('entries')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', entryId)
    if (error) {
      throw error
    }
  }

  async createTag(input: CreateTagInput): Promise<string> {
    const { data, error } = await this.client()
      .from('tags')
      .insert({
        user_id: this.userId,
        name: input.name.trim(),
        color: input.color ?? null,
      })
      .select('id')
      .single()
    if (error || !data) {
      throw error ?? new Error('Не удалось создать тег')
    }
    return data.id as string
  }

  async ensureTagByName(name: string): Promise<string> {
    const trimmed = name.trim()
    const normalized = trimmed.toLowerCase()
    const { data: existing, error } = await this.client()
      .from('tags')
      .select('id')
      .eq('user_id', this.userId)
      .eq('normalized_name', normalized)
      .maybeSingle()
    if (error) {
      throw error
    }
    if (existing?.id) {
      return existing.id as string
    }
    return this.createTag({ name: trimmed })
  }

  async toggleEntryTag(entryId: string, tagId: string): Promise<void> {
    const { data: existing } = await this.client()
      .from('entry_tags')
      .select('tag_id')
      .eq('entry_id', entryId)
      .eq('tag_id', tagId)
      .maybeSingle()
    if (existing) {
      const { error } = await this.client()
        .from('entry_tags')
        .delete()
        .eq('entry_id', entryId)
        .eq('tag_id', tagId)
      if (error) {
        throw error
      }
      return
    }
    const { error } = await this.client().from('entry_tags').insert({ entry_id: entryId, tag_id: tagId })
    if (error) {
      throw error
    }
  }

  async getSourceFileForSource(sourceId: string): Promise<SourceFile | undefined> {
    const { data, error } = await this.client()
      .from('source_files')
      .select('*')
      .eq('source_id', sourceId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error || !data) {
      return undefined
    }
    return mapSourceFile(data as DbSourceFileRow)
  }

  private async softDeleteExistingSourceFile(sourceId: string): Promise<void> {
    const existing = await this.getSourceFileForSource(sourceId)
    if (!existing) {
      return
    }
    const { data: row, error: selectError } = await this.client()
      .from('source_files')
      .select('storage_bucket, storage_path')
      .eq('id', existing.id)
      .single()
    if (selectError) {
      throw toThrownSupabaseError(selectError)
    }
    if (row?.storage_path) {
      const bucket = (row.storage_bucket as string) || SOURCE_FILES_BUCKET
      const { error: storageError } = await this.client()
        .storage.from(bucket)
        .remove([row.storage_path as string])
      if (storageError) {
        throw toThrownSupabaseError(storageError)
      }
    }
    const { error: updateError } = await this.client()
      .from('source_files')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', existing.id)
    if (updateError) {
      throw toThrownSupabaseError(updateError)
    }
  }

  async softDeleteSource(sourceId: string): Promise<void> {
    const { error } = await this.client()
      .from('sources')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', sourceId)
      .eq('user_id', this.userId)
    if (error) {
      throw toThrownSupabaseError(error)
    }
  }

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

    const fileId = crypto.randomUUID()
    const storagePath = buildSourceFileStoragePath(this.userId, sourceId, fileId, file.name)

    await this.softDeleteExistingSourceFile(sourceId)

    const { error: insertError } = await this.client().from('source_files').insert({
      id: fileId,
      user_id: this.userId,
      source_id: sourceId,
      storage_bucket: SOURCE_FILES_BUCKET,
      storage_path: storagePath,
      original_file_name: file.name,
      mime_type:
        file.type || (docType === 'pdf' ? 'application/pdf' : 'application/epub+zip'),
      file_size: file.size,
      file_type: docType,
    })
    if (insertError) {
      return { ok: false, error: insertError.message }
    }

    const { error: uploadError } = await this.client()
      .storage.from(SOURCE_FILES_BUCKET)
      .upload(storagePath, file, { upsert: false, contentType: file.type || undefined })
    if (uploadError) {
      await this.client().from('source_files').delete().eq('id', fileId)
      return { ok: false, error: uploadError.message }
    }

    const signedUrl = await this.createSignedUrlForPath(storagePath)
    const record: SourceFile = {
      id: fileId,
      userId: this.userId,
      sourceId,
      name: file.name,
      type: docType,
      mimeType: file.type || (docType === 'pdf' ? 'application/pdf' : 'application/epub+zip'),
      size: file.size,
      objectUrl: signedUrl ?? undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    return { ok: true, file: record }
  }

  async removeSourceFile(sourceId: string): Promise<void> {
    await this.softDeleteExistingSourceFile(sourceId)
  }

  async createExcerptFromSelection(input: CreateExcerptFromSelectionInput): Promise<string> {
    return this.createEntry({
      type: 'excerpt',
      sourceId: input.sourceId,
      content: input.content,
      comment: input.comment,
      page: input.page,
      position: input.position,
      locator: { ...input.locator, selectedText: input.content },
      tagIds: input.tagIds,
    })
  }

  private async createSignedUrlForPath(storagePath: string): Promise<string | null> {
    const { data, error } = await this.client()
      .storage.from(SOURCE_FILES_BUCKET)
      .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)
    if (error || !data?.signedUrl) {
      return null
    }
    return data.signedUrl
  }

  async createSignedUrlForSource(sourceId: string): Promise<string | null> {
    const file = await this.getSourceFileForSource(sourceId)
    if (!file) {
      return null
    }
    const { data: row } = await this.client()
      .from('source_files')
      .select('storage_path')
      .eq('id', file.id)
      .single()
    if (!row?.storage_path) {
      return null
    }
    return this.createSignedUrlForPath(row.storage_path as string)
  }
}

export function createSupabaseWorkspaceRepository(userId: string): WorkspaceRepository {
  return new SupabaseWorkspaceRepository(userId)
}