import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { sourceById } from '@/shared/lib/workspaceView'
import { SIGNED_URL_TTL_SECONDS } from '@/services/supabase/storagePaths'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PdfReader } from './PdfReader'
import { EpubReader } from './EpubReader'
import '@/shared/styles/reader.css'

export function ReaderPage() {
  const { sourceId } = useParams()
  const { workspace, getSourceFileForSource, createSignedUrlForSource, cloudRequiresAuth } =
    useWorkspace()
  const source = sourceId ? sourceById(workspace, sourceId) : undefined
  const sourceFileMeta = sourceId ? getSourceFileForSource(sourceId) : undefined
  const [readUrl, setReadUrl] = useState<string | null>(null)
  const [urlError, setUrlError] = useState<string | null>(null)

  useEffect(() => {
    if (!sourceId || !sourceFileMeta) {
      setReadUrl(null)
      return
    }

    let cancelled = false
    const load = async () => {
      setUrlError(null)
      const url =
        sourceFileMeta.objectUrl ?? (await createSignedUrlForSource(sourceId))
      if (!cancelled) {
        if (url) {
          setReadUrl(url)
        } else {
          setUrlError('Не удалось получить доступ к файлу.')
        }
      }
    }
    void load()

    const refreshMs = Math.max(60_000, (SIGNED_URL_TTL_SECONDS - 300) * 1000)
    const timer = window.setInterval(() => {
      void createSignedUrlForSource(sourceId).then((url) => {
        if (!cancelled && url) {
          setReadUrl(url)
        }
      })
    }, refreshMs)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [sourceId, sourceFileMeta?.id, createSignedUrlForSource])

  if (cloudRequiresAuth) {
    return (
      <div className="reader-shell">
        <main className="reader-shell__main">
          <EmptyState
            title="Нужен вход"
            description="Войдите, чтобы открыть документ из облачного хранилища."
            action={
              <Link to="/auth">
                <Button>Войти</Button>
              </Link>
            }
          />
        </main>
      </div>
    )
  }

  if (!sourceId || !source) {
    return (
      <div className="reader-shell">
        <main className="reader-shell__main">
          <EmptyState title="Источник не найден" description="Вернитесь к списку источников." />
        </main>
      </div>
    )
  }

  if (!sourceFileMeta) {
    return (
      <div className="reader-shell">
        <header className="reader-shell__header">
          <Link to={`/sources/${sourceId}`}>
            <Button variant="secondary">К источнику</Button>
          </Link>
        </header>
        <main className="reader-shell__main">
          <EmptyState
            title="Файл не прикреплён или удалён"
            description="Сохранённые фрагменты доступны на странице источника. При необходимости загрузите PDF или EPUB заново."
            action={
              <Link to={`/sources/${sourceId}`}>
                <Button>К источнику</Button>
              </Link>
            }
          />
        </main>
      </div>
    )
  }

  if (!readUrl) {
    return (
      <div className="reader-shell">
        <main className="reader-shell__main">
          <p className="reader-status" role="status">
            {urlError ?? 'Подготовка файла для чтения…'}
          </p>
        </main>
      </div>
    )
  }

  const sourceFile = { ...sourceFileMeta, objectUrl: readUrl }

  return (
    <div className="reader-shell">
      <header className="reader-shell__header">
        <Link to={`/sources/${sourceId}`}>
          <Button variant="secondary">Назад</Button>
        </Link>
        <h1 className="reader-shell__title">{source.title}</h1>
      </header>
      <main className="reader-shell__main">
        {sourceFile.type === 'pdf' ? (
          <PdfReader sourceId={sourceId} sourceTitle={source.title} sourceFile={sourceFile} />
        ) : (
          <EpubReader sourceId={sourceId} sourceTitle={source.title} sourceFile={sourceFile} />
        )}
      </main>
    </div>
  )
}