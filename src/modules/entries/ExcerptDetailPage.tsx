import { Link, useNavigate, useParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EmptyState } from '@/shared/ui/EmptyState'
import { TagChip } from '@/shared/ui/TagChip'
import { Button } from '@/shared/ui/Button'
import { entryById, sourceById, tagsForEntry } from '@/shared/lib/workspaceView'
import { formatShortDate } from '@/shared/lib/format'

export function ExcerptDetailPage() {
  const { excerptId } = useParams()
  const navigate = useNavigate()
  const { workspace, getSourceFileForSource, deleteEntry } = useWorkspace()
  const entry = excerptId ? entryById(workspace, excerptId) : undefined

  if (!entry || entry.type !== 'excerpt') {
    return (
      <PageLayout>
        <EmptyState title="Фрагмент не найден" description="Вернитесь к списку фрагментов." />
      </PageLayout>
    )
  }

  const source = entry.sourceId ? sourceById(workspace, entry.sourceId) : undefined
  const tags = tagsForEntry(workspace, entry)
  const hasReaderFile = entry.sourceId
    ? Boolean(getSourceFileForSource(entry.sourceId)?.objectUrl)
    : false

  const locatorHint =
    entry.locator?.type === 'pdf'
      ? [
          entry.locator.ocr ? 'OCR' : null,
          entry.locator.manual ? 'вручную' : null,
          entry.locator.page != null ? `стр. ${entry.locator.page}` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : null

  return (
    <PageLayout
      maxWidth="narrow"
      title="Фрагмент"
      subtitle={`Сохранён ${formatShortDate(entry.updatedAt)}${
        entry.page ? ` · стр. ${entry.page}` : ''
      }`}
      actions={
        <>
          {source && hasReaderFile ? (
            <Link to={`/sources/${source.id}/read`}>
              <Button>Открыть в читалке</Button>
            </Link>
          ) : null}
          {source ? (
            <Link to={`/sources/${source.id}`}>
              <Button variant="secondary">Источник</Button>
            </Link>
          ) : null}
          <Link to="/excerpts">
            <Button variant="ghost">К списку</Button>
          </Link>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              if (!window.confirm('Удалить этот фрагмент? Действие нельзя отменить в прототипе.')) {
                return
              }
              void deleteEntry(entry.id).then(() => navigate('/excerpts'))
            }}
            style={{ color: 'var(--color-danger)' }}
          >
            Удалить
          </Button>
        </>
      }
    >
      {source ? (
        <p className="card__meta">
          {source.title}
          {source.author ? `, ${source.author}` : ''}
        </p>
      ) : (
        <p className="card__meta">Без источника</p>
      )}

      {locatorHint ? <p className="field__hint">Место в документе: {locatorHint}</p> : null}

      {tags.length > 0 ? (
        <div className="chip-row" style={{ marginBottom: 'var(--space-4)' }}>
          {tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} to={`/tags/${tag.id}`} />
          ))}
        </div>
      ) : null}

      <section className="panel stack">
        <h2 className="panel__title">Текст</h2>
        <p
          className="card__body"
          style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.65 }}
        >
          {entry.content}
        </p>
      </section>

      {entry.comment ? (
        <section className="panel stack" style={{ marginTop: 'var(--space-4)' }}>
          <h2 className="panel__title">Комментарий</h2>
          <p className="card__body" style={{ margin: 0, overflowWrap: 'anywhere' }}>
            {entry.comment}
          </p>
        </section>
      ) : null}
    </PageLayout>
  )
}