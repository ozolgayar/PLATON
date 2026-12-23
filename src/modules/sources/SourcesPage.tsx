import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { SourceCard } from '@/shared/ui/SourceCard'
import { EmptyState } from '@/shared/ui/EmptyState'
import { activeSources, excerptCountBySource } from '@/shared/lib/workspaceView'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/ui/Button'

export function SourcesPage() {
  const { workspace } = useWorkspace()
  const sources = activeSources(workspace)

  return (
    <PageLayout
      title="Источники"
      subtitle="Книги, статьи и другие материалы, к которым привязаны фрагменты."
      actions={
        <Link to="/sources/new">
          <Button>Добавить источник</Button>
        </Link>
      }
    >
      {sources.length === 0 ? (
        <EmptyState
          title="Источников пока нет"
          description="Добавьте книгу, статью или публикацию при создании первого фрагмента."
          action={
            <Link to="/sources/new">
              <Button>Добавить источник</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid-cards grid-cards--wide">
          {sources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              excerptCount={excerptCountBySource(workspace, source.id)}
            />
          ))}
        </div>
      )}
    </PageLayout>
  )
}