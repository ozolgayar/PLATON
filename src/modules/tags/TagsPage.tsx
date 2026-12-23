import { Link } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EmptyState } from '@/shared/ui/EmptyState'
import { TagChip } from '@/shared/ui/TagChip'
import { entriesForTag } from '@/shared/lib/workspaceView'

export function TagsPage() {
  const { workspace } = useWorkspace()

  return (
    <PageLayout
      title="Теги"
      subtitle="Темы и метки для пересечений между фрагментами и заметками."
    >
      {workspace.tags.length === 0 ? (
        <EmptyState
          title="Тегов пока нет"
          description="Создайте тег при добавлении фрагмента или заметки."
        />
      ) : (
        <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {workspace.tags.map((tag) => (
            <li key={tag.id}>
              <Link
                to={`/tags/${tag.id}`}
                className="card card--interactive"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 'var(--space-3)',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <TagChip name={tag.name} />
                  <span className="card__meta">{entriesForTag(workspace, tag.id).length} записей</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageLayout>
  )
}