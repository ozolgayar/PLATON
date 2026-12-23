import { useParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EmptyState } from '@/shared/ui/EmptyState'
import { TagChip } from '@/shared/ui/TagChip'
import { NoteForm } from './NoteForm'
import { entryById, tagsForEntry } from '@/shared/lib/workspaceView'
import { backlinks } from '@/services/db/mock/workspaceStore'
import { formatShortDate } from '@/shared/lib/format'

export function NoteDetailPage() {
  const { noteId } = useParams()
  const { workspace } = useWorkspace()
  const entry = noteId ? entryById(workspace, noteId) : undefined

  if (!entry || entry.type !== 'note') {
    return (
      <PageLayout>
        <EmptyState title="Заметка не найдена" description="Выберите заметку из списка." />
      </PageLayout>
    )
  }

  const tags = tagsForEntry(workspace, entry)
  const inbound = backlinks(workspace, entry.id)

  return (
    <PageLayout
      maxWidth="narrow"
      title={entry.title ?? 'Заметка'}
      subtitle={`Обновлено ${formatShortDate(entry.updatedAt)}`}
    >
      <section className="panel">
        <h2 className="panel__title">Просмотр</h2>
        <div className="chip-row" style={{ marginBottom: 'var(--space-3)' }}>
          {tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} to={`/tags/${tag.id}`} />
          ))}
        </div>
        <pre
          style={{
            margin: 0,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            fontFamily: 'var(--font-sans)',
            fontSize: '1rem',
            lineHeight: 1.65,
          }}
        >
          {entry.content}
        </pre>
        {inbound.length > 0 ? (
          <p className="card__meta" style={{ marginTop: 'var(--space-4)' }}>
            Backlinks (mock): {inbound.length} входящих связей из entry_links
          </p>
        ) : null}
      </section>

      <NoteForm
        mode="edit"
        entryId={entry.id}
        initialTitle={entry.title ?? ''}
        initialContent={entry.content}
        initialTagIds={entry.tagIds}
      />
    </PageLayout>
  )
}