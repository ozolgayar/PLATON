import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { EntryCard } from '@/shared/ui/EntryCard'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Field, Select } from '@/shared/ui/Field'
import { Button } from '@/shared/ui/Button'
import {
  activeEntries,
  activeSources,
  sourceById,
  tagsForEntry,
} from '@/shared/lib/workspaceView'

export function ExcerptsPage() {
  const { workspace } = useWorkspace()
  const [sourceFilter, setSourceFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')

  const excerpts = useMemo(() => {
    return activeEntries(workspace)
      .filter((e) => e.type === 'excerpt')
      .filter((e) => (sourceFilter === 'all' ? true : e.sourceId === sourceFilter))
      .filter((e) => (tagFilter === 'all' ? true : e.tagIds.includes(tagFilter)))
  }, [workspace, sourceFilter, tagFilter])

  return (
    <PageLayout
      title="Фрагменты"
      subtitle="Цитаты и отрывки с привязкой к источнику, странице и тегам."
      actions={
        <Link to="/excerpts/new">
          <Button>Добавить фрагмент</Button>
        </Link>
      }
    >
      <div className="filter-bar panel">
        <Field label="Источник">
          <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">Все</option>
            {activeSources(workspace).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Тег">
          <Select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
            <option value="all">Все</option>
            {workspace.tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {excerpts.length === 0 ? (
        <EmptyState
          title="Фрагментов пока нет"
          description="Добавьте первый фрагмент из книги или статьи."
          action={
            <Link to="/excerpts/new">
              <Button>Добавить фрагмент</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid-cards">
          {excerpts.map((entry) => (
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