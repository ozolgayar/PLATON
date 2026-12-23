import { Link, useParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EntryCard } from '@/shared/ui/EntryCard'
import { EmptyState } from '@/shared/ui/EmptyState'
import { TagChip } from '@/shared/ui/TagChip'
import { entriesForTag, sourceById, tagById, tagsForEntry } from '@/shared/lib/workspaceView'

function relatedTags(workspace: ReturnType<typeof useWorkspace>['workspace'], tagId: string) {
  const entries = entriesForTag(workspace, tagId)
  const counts = new Map<string, number>()
  for (const entry of entries) {
    for (const id of entry.tagIds) {
      if (id === tagId) {
        continue
      }
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ tag: tagById(workspace, id), count }))
    .filter((row): row is { tag: NonNullable<typeof row.tag>; count: number } => Boolean(row.tag))
    .sort((a, b) => b.count - a.count)
}

export function TagDetailPage() {
  const { tagId } = useParams()
  const { workspace } = useWorkspace()
  const tag = tagId ? tagById(workspace, tagId) : undefined

  if (!tag) {
    return (
      <PageLayout>
        <EmptyState title="Тег не найден" description="Вернитесь к списку тегов." />
      </PageLayout>
    )
  }

  const entries = entriesForTag(workspace, tag.id)
  const related = relatedTags(workspace, tag.id)

  return (
    <PageLayout
      title={tag.name}
      subtitle="Записи с этим тегом и тематические пересечения с другими тегами."
    >
      {related.length > 0 ? (
        <section className="panel">
          <h2 className="panel__title">Часто встречается вместе</h2>
          <p className="field__hint" style={{ marginTop: 0 }}>
            Это пересечения по записям, не доказанная смысловая связь.
          </p>
          <div className="chip-row">
            {related.map(({ tag: other, count }) => (
              <Link key={other.id} to={`/tags/${other.id}`} style={{ textDecoration: 'none' }}>
                <TagChip name={`${other.name} (${count})`} />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState title="Записей с этим тегом нет" description="Назначьте тег фрагменту или заметке." />
      ) : (
        <div className="grid-cards">
          {entries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              source={entry.sourceId ? sourceById(workspace, entry.sourceId) : undefined}
              tags={tagsForEntry(workspace, entry)}
            />
          ))}
        </div>
      )}
    </PageLayout>
  )
}