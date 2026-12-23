import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { SourceFile } from '@/services/db/types'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { formatFileSize, sourceFileTypeLabel } from '@/modules/reader/reader-utils'

const FILE_DELETE_CONFIRM =
  'Файл PDF/EPUB будет удалён из хранилища, но источник, фрагменты, заметки и теги сохранятся. После удаления файл нельзя будет открыть в Reader.'

interface SourceDocumentBlockProps {
  sourceId: string
}

export function SourceDocumentBlock({ sourceId }: SourceDocumentBlockProps) {
  const { getSourceFileForSource, attachSourceFile, removeSourceFile, cloudMode } = useWorkspace()
  const file = getSourceFileForSource(sourceId)
  const inputRef = useRef<HTMLInputElement>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [confirmDeleteFile, setConfirmDeleteFile] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [fileWasRemoved, setFileWasRemoved] = useState(false)

  const pickFile = () => inputRef.current?.click()

  const onFileChange = () => {
    const selected = inputRef.current?.files?.[0]
    if (!selected) {
      return
    }
    void attachSourceFile(sourceId, selected).then((result) => {
      if (result.ok) {
        setErrorMessage(null)
        setSuccessMessage(null)
        setFileWasRemoved(false)
      } else {
        setErrorMessage(result.error)
      }
    })
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const onConfirmRemoveFile = () => {
    setRemoving(true)
    setErrorMessage(null)
    void removeSourceFile(sourceId)
      .then(() => {
        setConfirmDeleteFile(false)
        setFileWasRemoved(true)
        setSuccessMessage('Файл удалён. Фрагменты и заметки сохранены.')
      })
      .catch((err: unknown) => {
        setErrorMessage(err instanceof Error ? err.message : 'Не удалось удалить файл.')
      })
      .finally(() => {
        setRemoving(false)
      })
  }

  const storageHint = cloudMode
    ? 'Файл хранится в облаке Supabase после входа.'
    : 'В demo-режиме файл доступен только до обновления страницы.'

  return (
    <section className="panel stack" style={{ marginTop: 'var(--space-5)' }}>
      <h2 className="panel__title">Документ</h2>
      <p className="field__hint" style={{ margin: 0 }}>
        {storageHint} Удаление файла не затрагивает источник, фрагменты, заметки и теги.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.epub,application/pdf,application/epub+zip"
        className="sr-only"
        onChange={onFileChange}
      />

      {successMessage ? (
        <p className="toast-inline" role="status">
          {successMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="reader-status reader-status--error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {!file ? (
        <div className="stack">
          {fileWasRemoved ? (
            <p className="field__hint" style={{ margin: 0 }}>
              Файл удалён. Сохранённые фрагменты и заметки доступны.
            </p>
          ) : (
            <p className="card__meta" style={{ margin: 0 }}>
              Файл не прикреплён
            </p>
          )}
          <Button type="button" onClick={pickFile}>
            {fileWasRemoved ? 'Загрузить файл заново' : 'Добавить PDF/EPUB'}
          </Button>
        </div>
      ) : (
        <AttachedFileMeta
          file={file}
          sourceId={sourceId}
          confirmDeleteFile={confirmDeleteFile}
          removing={removing}
          onReplace={pickFile}
          onRequestRemove={() => {
            setSuccessMessage(null)
            setConfirmDeleteFile(true)
          }}
          onCancelRemove={() => setConfirmDeleteFile(false)}
          onConfirmRemove={onConfirmRemoveFile}
        />
      )}
    </section>
  )
}

function AttachedFileMeta({
  file,
  sourceId,
  confirmDeleteFile,
  removing,
  onReplace,
  onRequestRemove,
  onCancelRemove,
  onConfirmRemove,
}: {
  file: SourceFile
  sourceId: string
  confirmDeleteFile: boolean
  removing: boolean
  onReplace: () => void
  onRequestRemove: () => void
  onCancelRemove: () => void
  onConfirmRemove: () => void
}) {
  return (
    <div className="stack">
      <p className="card__meta" style={{ margin: 0 }}>
        {file.name} · {sourceFileTypeLabel(file.type)} · {formatFileSize(file.size)}
      </p>
      {confirmDeleteFile ? (
        <div className="panel stack" style={{ padding: 'var(--space-4)' }}>
          <p className="card__body" style={{ margin: 0 }}>
            {FILE_DELETE_CONFIRM}
          </p>
          <div className="form-actions">
            <Button type="button" variant="secondary" disabled={removing} onClick={onConfirmRemove}>
              Удалить файл
            </Button>
            <Button type="button" variant="ghost" disabled={removing} onClick={onCancelRemove}>
              Отмена
            </Button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          <Link to={`/sources/${sourceId}/read`}>
            <Button>Читать</Button>
          </Link>
          <Button type="button" variant="secondary" onClick={onReplace}>
            Заменить файл
          </Button>
          <Button type="button" variant="ghost" onClick={onRequestRemove}>
            Удалить файл
          </Button>
        </div>
      )}
    </div>
  )
}