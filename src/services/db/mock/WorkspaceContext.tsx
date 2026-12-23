import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  CreateEntryInput,
  CreateExcerptFromSelectionInput,
  CreateSourceInput,
  CreateTagInput,
  SourceFile,
  UpdateEntryInput,
} from '@/services/db/types'
import { useAuth } from '@/services/auth/AuthProvider'
import type { WorkspaceRepository } from '@/services/db/repositories'
import { createMockWorkspaceRepository } from './mockWorkspaceRepository'
import { createSupabaseWorkspaceRepository } from '@/services/db/supabase/supabaseWorkspaceRepository'
import { formatSupabaseError } from '@/services/supabase/errors'
import { ensureUserProfile } from '@/services/supabase/ensureProfile'
import {
  createEmptyWorkspace,
  createInitialWorkspace,
  getSourceFile,
  type WorkspaceSnapshot,
} from './workspaceStore'

export type AttachFileResult = { ok: true; file: SourceFile } | { ok: false; error: string }

interface WorkspaceContextValue {
  workspace: WorkspaceSnapshot
  workspaceLoading: boolean
  workspaceError: string | null
  cloudMode: boolean
  cloudRequiresAuth: boolean
  refreshWorkspace: () => Promise<void>
  createSource: (input: CreateSourceInput) => Promise<string>
  createEntry: (input: CreateEntryInput) => Promise<string>
  patchEntry: (entryId: string, input: UpdateEntryInput) => Promise<void>
  createTag: (input: CreateTagInput) => Promise<string>
  ensureTagByName: (name: string) => Promise<string>
  toggleEntryTag: (entryId: string, tagId: string) => Promise<void>
  deleteEntry: (entryId: string) => Promise<void>
  getSourceFileForSource: (sourceId: string) => SourceFile | undefined
  attachSourceFile: (sourceId: string, file: File) => Promise<AttachFileResult>
  removeSourceFile: (sourceId: string) => Promise<void>
  softDeleteSource: (sourceId: string) => Promise<void>
  createExcerptFromSelection: (input: CreateExcerptFromSelectionInput) => Promise<string>
  createSignedUrlForSource: (sourceId: string) => Promise<string | null>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { dataMode, session, user, loading: authLoading } = useAuth()
  const cloudMode = dataMode === 'supabase'
  const cloudRequiresAuth = cloudMode && !session

  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() =>
    cloudMode ? createEmptyWorkspace() : createInitialWorkspace(),
  )
  const [workspaceLoading, setWorkspaceLoading] = useState(cloudMode)
  const [workspaceError, setWorkspaceError] = useState<string | null>(null)
  const workspaceRef = useRef(workspace)
  workspaceRef.current = workspace

  const repoRef = useRef<WorkspaceRepository | null>(null)

  const refreshWorkspace = useCallback(async () => {
    if (!repoRef.current) {
      setWorkspace(createEmptyWorkspace())
      setWorkspaceLoading(false)
      return
    }
    setWorkspaceLoading(true)
    setWorkspaceError(null)
    try {
      const snapshot = await repoRef.current.load()
      setWorkspace(snapshot)
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Не удалось загрузить данные')
    } finally {
      setWorkspaceLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) {
      return
    }
    if (cloudMode && session && user) {
      repoRef.current = createSupabaseWorkspaceRepository(user.id)
      void refreshWorkspace()
      return
    }
    if (!cloudMode) {
      repoRef.current = createMockWorkspaceRepository(
        () => workspaceRef.current,
        setWorkspace,
      )
      setWorkspace(createInitialWorkspace())
      setWorkspaceLoading(false)
      setWorkspaceError(null)
      return
    }
    repoRef.current = null
    setWorkspace(createEmptyWorkspace())
    setWorkspaceLoading(false)
  }, [authLoading, cloudMode, session, user, refreshWorkspace])

  const runMutation = useCallback(
    async <T,>(fn: (repo: WorkspaceRepository) => Promise<T>): Promise<T> => {
      if (cloudMode && (!session || !user)) {
        throw new Error('Нет сессии. Войдите для сохранения в облаке.')
      }
      const repo = repoRef.current
      if (!repo) {
        throw new Error('Облачное хранилище не инициализировано. Обновите страницу или войдите снова.')
      }
      try {
        if (cloudMode) {
          if (!user) {
            throw new Error('Нет сессии. Войдите для сохранения в облаке.')
          }
          await ensureUserProfile(user)
        }
        const result = await fn(repo)
        if (cloudMode) {
          await refreshWorkspace()
        }
        return result
      } catch (err) {
        const message = formatSupabaseError(err)
        setWorkspaceError(message)
        throw new Error(message)
      }
    },
    [cloudMode, cloudRequiresAuth, refreshWorkspace, session, user],
  )

  const createSource = useCallback(
    (input: CreateSourceInput) => runMutation((repo) => repo.createSource(input)),
    [runMutation],
  )

  const createEntry = useCallback(
    (input: CreateEntryInput) => runMutation((repo) => repo.createEntry(input)),
    [runMutation],
  )

  const patchEntry = useCallback(
    (entryId: string, input: UpdateEntryInput) =>
      runMutation((repo) => repo.patchEntry(entryId, input)),
    [runMutation],
  )

  const createTag = useCallback(
    (input: CreateTagInput) => runMutation((repo) => repo.createTag(input)),
    [runMutation],
  )

  const ensureTagByName = useCallback(
    (name: string) => runMutation((repo) => repo.ensureTagByName(name)),
    [runMutation],
  )

  const toggleEntryTag = useCallback(
    (entryId: string, tagId: string) =>
      runMutation((repo) => repo.toggleEntryTag(entryId, tagId)),
    [runMutation],
  )

  const deleteEntry = useCallback(
    (entryId: string) => runMutation((repo) => repo.deleteEntry(entryId)),
    [runMutation],
  )

  const getSourceFileForSource = useCallback(
    (sourceId: string) => getSourceFile(workspace, sourceId),
    [workspace],
  )

  const attachSourceFile = useCallback(
    (sourceId: string, file: File) =>
      runMutation(async (repo) => {
        const result = await repo.attachSourceFile(sourceId, file)
        if (result.ok && cloudMode) {
          setWorkspace((prev) => {
            const rest = prev.sourceFiles.filter((f) => f.sourceId !== sourceId)
            return { ...prev, sourceFiles: [result.file, ...rest] }
          })
        }
        return result
      }),
    [runMutation, cloudMode],
  )

  const removeSourceFile = useCallback(
    (sourceId: string) => runMutation((repo) => repo.removeSourceFile(sourceId)),
    [runMutation],
  )

  const softDeleteSource = useCallback(
    (sourceId: string) => runMutation((repo) => repo.softDeleteSource(sourceId)),
    [runMutation],
  )

  const createExcerptFromSelection = useCallback(
    (input: CreateExcerptFromSelectionInput) =>
      runMutation((repo) => repo.createExcerptFromSelection(input)),
    [runMutation],
  )

  const createSignedUrlForSource = useCallback(
    (sourceId: string) => {
      if (cloudRequiresAuth || !repoRef.current) {
        return Promise.resolve(null)
      }
      return repoRef.current.createSignedUrlForSource(sourceId)
    },
    [cloudRequiresAuth],
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      workspaceLoading,
      workspaceError,
      cloudMode,
      cloudRequiresAuth,
      refreshWorkspace,
      createSource,
      createEntry,
      patchEntry,
      createTag,
      ensureTagByName,
      toggleEntryTag,
      deleteEntry,
      getSourceFileForSource,
      attachSourceFile,
      removeSourceFile,
      softDeleteSource,
      createExcerptFromSelection,
      createSignedUrlForSource,
    }),
    [
      workspace,
      workspaceLoading,
      workspaceError,
      cloudMode,
      cloudRequiresAuth,
      refreshWorkspace,
      createSource,
      createEntry,
      patchEntry,
      createTag,
      ensureTagByName,
      toggleEntryTag,
      deleteEntry,
      getSourceFileForSource,
      attachSourceFile,
      removeSourceFile,
      softDeleteSource,
      createExcerptFromSelection,
      createSignedUrlForSource,
    ],
  )

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  )
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider')
  }
  return ctx
}