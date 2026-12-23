import { Link } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EntryCard } from '@/shared/ui/EntryCard'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Button } from '@/shared/ui/Button'
import { activeEntries, tagsForEntry } from '@/shared/lib/workspaceView'

export function NotesPage() {
  const { workspace } = useWorkspace()
  const notes = activeEntries(workspace).filter((e) => e.type === 'note')

  return (
    <PageLayout
      title="Заметки"
      subtitle="Собственные мысли и синтез — независимо от источников."
      actions={
        <Link to="/notes/new">
          <Button>Новая заметка</Button>
        </Link>
      }
    >
      {notes.length === 0 ? (
        <EmptyState
          title="Заметок пока нет"
          description="Создайте первую мысль."
          action={
            <Link to="/notes/new">
              <Button>Новая заметка</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid-cards">
          {notes.map((entry) => (
            <EntryCard key={entry.id} entry={entry} tags={tagsForEntry(workspace, entry)} />
          ))}
        </div>
      )}
    </PageLayout>
  )
}