import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { PageLayout } from '@/shared/layout/PageLayout'
import { Field, Input } from '@/shared/ui/Field'
import { SourceCard } from '@/shared/ui/SourceCard'
import { EntryCard } from '@/shared/ui/EntryCard'
import { TagChip } from '@/shared/ui/TagChip'
import {
  excerptCountBySource,
  searchWorkspace,
  sourceById,
  tagsForEntry,
} from '@/shared/lib/workspaceView'
import { Link } from 'react-router-dom'

export function SearchPage() {
  const { workspace } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''

  const results = useMemo(() => searchWorkspace(workspace, query), [workspace, query])

  return (
    <PageLayout title="Поиск" subtitle="Mock-поиск по заголовкам, тексту и тегам (ilike-логика).">
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const q = String(data.get('q') ?? '').trim()
          setParams(q ? { q } : {})
        }}
      >
        <Field label="Запрос">
          <Input name="q" defaultValue={query} placeholder="Идея, автор, тег…" />
        </Field>
      </form>

      {query ? (
        <div className="stack stack--lg">
          {results.sources.length > 0 ? (
            <section>
              <h2 className="panel__title">Источники</h2>
              <div className="grid-cards">
                {results.sources.map((source) => (
                  <SourceCard
                    key={source.id}
                    source={source}
                    excerptCount={excerptCountBySource(workspace, source.id)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {results.entries.length > 0 ? (
            <section>
              <h2 className="panel__title">Записи</h2>
              <div className="grid-cards">
                {results.entries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    source={entry.sourceId ? sourceById(workspace, entry.sourceId) : undefined}
                    tags={tagsForEntry(workspace, entry)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {results.tags.length > 0 ? (
            <section>
              <h2 className="panel__title">Теги</h2>
              <div className="chip-row">
                {results.tags.map((tag) => (
                  <Link key={tag.id} to={`/tags/${tag.id}`}>
                    <TagChip name={tag.name} />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {results.sources.length === 0 &&
          results.entries.length === 0 &&
          results.tags.length === 0 ? (
            <p className="card__meta">Ничего не найдено по запросу «{query}».</p>
          ) : null}
        </div>
      ) : (
        <p className="card__meta">Введите запрос — поиск работает локально в прототипе.</p>
      )}
    </PageLayout>
  )
}