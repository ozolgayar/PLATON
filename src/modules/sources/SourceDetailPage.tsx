import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EntryCard } from '@/shared/ui/EntryCard'
import { EmptyState } from '@/shared/ui/EmptyState'
import { sourceById, activeEntries, tagsForEntry } from '@/shared/lib/workspaceView'
import { formatShortDate, sourceTypeLabel } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { SourceDocumentBlock } from './SourceDocumentBlock'

const SOURCE_HIDE_CONFIRM =
  'Источник будет скрыт из библиотеки. Фрагменты и заметки останутся доступны.'

export function SourceDetailPage() {
  const { sourceId } = useParams()
  const navigate = useNavigate()
  const { workspace, getSourceFileForSource, softDeleteSource } = useWorkspace()
  const source = sourceId ? sourceById(workspace, sourceId) : undefined
  const sourceFile = source ? getSourceFileForSource(source.id) : undefined
  const [confirmHideSource, setConfirmHideSource] = useState(false)
  const [hideSourceError, setHideSourceError] = useState<string | null>(null)
  const [hidingSource, setHidingSource] = useState(false)

  if (!source) {
    return (
      <PageLayout>
        <EmptyState title="Источник не найден" description="Вернитесь к списку источников." />
      </PageLayout>
    )
  }

  const excerpts = activeEntries(workspace).filter(
    (e) => e.type === 'excerpt' && e.sourceId === source.id,
  )

  const onConfirmHideSource = () => {
    setHidingSource(true)
    setHideSourceError(null)
    void softDeleteSource(source.id)
      .then(() => {
        navigate('/sources')
      })
      .catch((err: unknown) => {
        setHideSourceError(err instanceof Error ? err.message : 'Не удалось скрыть источник.')
      })
      .finally(() => {
        setHidingSource(false)
      })
  }

  return (
    <PageLayout
      maxWidth="narrow"
      title={source.title}
      subtitle={`${source.author ? `${source.author} · ` : ''}${sourceTypeLabel(source.type)}${
        source.publicationYear != null ? ` · ${source.publicationYear}` : ''
      } · обновлено ${formatShortDate(source.updatedAt)}`}
      actions={
        <>
          {sourceFile ? (
            <Link to={`/sources/${source.id}/read`}>
              <Button>Читать</Button>
            </Link>
          ) : null}
          <Link to="/excerpts/new">
            <Button variant={sourceFile ? 'secondary' : undefined}>Добавить фрагмент</Button>
          </Link>
        </>
      }
    >
      {source.description ? <p className="card__body">{source.description}</p> : null}

      <SourceDocumentBlock sourceId={source.id} />

      <section className="stack">
        <h2 className="section-heading">Фрагменты ({excerpts.length})</h2>
        {excerpts.length === 0 ? (
          <EmptyState
            title="Фрагментов пока нет"
            description="Добавьте первый фрагмент из этой книги или статьи."
          />
        ) : (
          <div className="grid-cards">
            {excerpts.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                source={source}
                tags={tagsForEntry(workspace, entry)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="panel stack" style={{ marginTop: 'var(--space-6)' }}>
        <h2 className="panel__title">Источник в библиотеке</h2>
        <p className="field__hint" style={{ margin: 0 }}>
          Скрытие источника не удаляет фрагменты, заметки, теги и связи в графе. Файл книги при этом
          не удаляется — для освобождения места используйте «Удалить файл» выше.
        </p>
        {hideSourceError ? (
          <p className="reader-status reader-status--error" role="alert">
            {hideSourceError}
          </p>
        ) : null}
        {confirmHideSource ? (
          <div className="panel stack" style={{ padding: 'var(--space-4)' }}>
            <p className="card__body" style={{ margin: 0 }}>
              {SOURCE_HIDE_CONFIRM}
            </p>
            <div className="form-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={hidingSource}
                onClick={onConfirmHideSource}
              >
                Скрыть источник
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={hidingSource}
                onClick={() => setConfirmHideSource(false)}
              >
                Отмена
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setConfirmHideSource(true)}>
            Скрыть источник из библиотеки
          </Button>
        )}
      </section>
    </PageLayout>
  )
}