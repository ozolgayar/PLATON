import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SourceType } from '@/services/db/types'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { Field, Input, Select, Textarea } from '@/shared/ui/Field'
import {
  detectDocumentType,
  formatFileSize,
  sourceFileTypeLabel,
} from '@/modules/reader/reader-utils'

export function SourceForm() {
  const { createSource, attachSourceFile } = useWorkspace()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [type, setType] = useState<SourceType>('book')
  const [publicationYear, setPublicationYear] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const pickFile = () => fileInputRef.current?.click()

  const onFileSelected = () => {
    const file = fileInputRef.current?.files?.[0]
    if (!file) {
      return
    }
    const docType = detectDocumentType(file)
    if (!docType) {
      setFileError('Выберите файл PDF или EPUB.')
      setDocumentFile(null)
      return
    }
    setFileError(null)
    setDocumentFile(file)
    if (!title.trim()) {
      const guess = file.name.replace(/\.(pdf|epub)$/i, '').replace(/[_-]+/g, ' ')
      setTitle(guess)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      return
    }

    const year = publicationYear.trim() ? Number(publicationYear) : undefined
    let id: string
    try {
      id = await createSource({
        title,
        author: author.trim() || undefined,
        type,
        publicationYear: Number.isFinite(year) ? year : undefined,
        url: url.trim() || undefined,
        description: description.trim() || undefined,
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Не удалось создать источник'
      if (import.meta.env.DEV) {
        console.error('[createSource]', err)
      }
      setFileError(message)
      return
    }

    if (!id) {
      navigate('/sources')
      return
    }

    if (documentFile) {
      const attached = await attachSourceFile(id, documentFile)
      if (!attached.ok) {
        setFileError(attached.error)
        navigate(`/sources/${id}`)
        return
      }
      navigate(`/sources/${id}/read`)
      return
    }

    navigate(`/sources/${id}`)
  }

  const hasDocument = Boolean(documentFile)

  return (
    <form className="form-grid panel" onSubmit={(e) => void onSubmit(e)}>
      <Field
        label="Файл книги (PDF или EPUB)"
        hint="PDF/EPUB загружается в ваше частное хранилище Supabase (после входа) или остаётся в локальном demo-режиме. Текст можно выделять и сохранять как фрагменты."
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.epub,application/pdf,application/epub+zip"
          className="sr-only"
          onChange={onFileSelected}
        />
        <div className="form-actions" style={{ paddingTop: 0 }}>
          <Button type="button" variant="secondary" onClick={pickFile}>
            {hasDocument ? 'Выбрать другой файл' : 'Выбрать PDF/EPUB'}
          </Button>
        </div>
        {documentFile ? (
          <p className="card__meta" style={{ margin: 0 }}>
            {documentFile.name}
            {(() => {
              const docType = detectDocumentType(documentFile)
              return docType ? ` · ${sourceFileTypeLabel(docType)}` : ''
            })()}
            {' · '}
            {formatFileSize(documentFile.size)}
          </p>
        ) : (
          <p className="field__hint" style={{ margin: 0 }}>
            Можно создать источник без файла и прикрепить документ позже.
          </p>
        )}
        {fileError ? <p className="reader-status reader-status--error">{fileError}</p> : null}
      </Field>

      <Field label="Название" hint="Книга, статья или другой материал.">
        <Input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например: Государство"
        />
      </Field>

      <Field label="Автор">
        <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Необязательно" />
      </Field>

      <div className="filter-bar">
        <Field label="Тип">
          <Select value={type} onChange={(e) => setType(e.target.value as SourceType)}>
            <option value="book">Книга</option>
            <option value="article">Статья</option>
            <option value="publication">Публикация</option>
            <option value="other">Другое</option>
          </Select>
        </Field>
        <Field label="Год">
          <Input
            value={publicationYear}
            onChange={(e) => setPublicationYear(e.target.value)}
            inputMode="numeric"
            placeholder="2024"
          />
        </Field>
      </div>

      <Field label="Ссылка">
        <Input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
        />
      </Field>

      <Field label="Описание">
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Кратко о чём материал"
        />
      </Field>

      <div className="form-actions">
        <Button type="submit">{hasDocument ? 'Создать и читать' : 'Создать источник'}</Button>
        <Button type="button" variant="secondary" onClick={() => navigate('/sources')}>
          Отмена
        </Button>
      </div>
    </form>
  )
}