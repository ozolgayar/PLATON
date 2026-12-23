import { Link } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { EntryCard } from '@/shared/ui/EntryCard'
import { PageLayout } from '@/shared/layout/PageLayout'
import {
  activeEntries,
  activeSources,
  sourceById,
  tagsForEntry,
} from '@/shared/lib/workspaceView'

export function WorkspacePage() {
  const { workspace } = useWorkspace()
  const recent = [...activeEntries(workspace)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5)

  return (
    <PageLayout
      title="Рабочее пространство"
      subtitle="Источники, фрагменты и заметки в одном спокойном месте."
      actions={
        <>
          <Link to="/excerpts/new">
            <Button>Добавить фрагмент</Button>
          </Link>
          <Link to="/notes/new">
            <Button variant="secondary">Новая заметка</Button>
          </Link>
        </>
      }
    >
      <div className="stack stack--lg">
        <section className="panel">
          <h2 className="panel__title">Кратко</h2>
          <p className="card__meta" style={{ margin: 0 }}>
            {activeSources(workspace).length} источников ·{' '}
            {activeEntries(workspace).filter((e) => e.type === 'excerpt').length} фрагментов ·{' '}
            {activeEntries(workspace).filter((e) => e.type === 'note').length} заметок ·{' '}
            {workspace.tags.length} тегов
          </p>
        </section>

        <section>
          <h2 className="section-heading">Недавнее</h2>
          <div className="grid-cards">
            {recent.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                source={entry.sourceId ? sourceById(workspace, entry.sourceId) : undefined}
                tags={tagsForEntry(workspace, entry)}
              />
            ))}
          </div>
        </section>
      </div>
    </PageLayout>
  )
}