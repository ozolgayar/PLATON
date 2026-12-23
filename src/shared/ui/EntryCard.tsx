import { Link } from 'react-router-dom'
import { formatShortDate, truncate } from '@/shared/lib/format'
import type { Entry, Source, Tag } from '@/services/db/types'
import { TagChip } from './TagChip'

interface EntryCardProps {
  entry: Entry
  source?: Source
  tags: Tag[]
}

export function EntryCard({ entry, source, tags }: EntryCardProps) {
  const path = entry.type === 'note' ? `/notes/${entry.id}` : `/excerpts/${entry.id}`

  return (
    <Link to={path} className="card card--interactive" style={{ textDecoration: 'none', color: 'inherit' }}>
      {entry.type === 'note' ? (
        <>
          <h2 className="card__title">{entry.title}</h2>
          <p className="card__body">{truncate(entry.content, 160)}</p>
        </>
      ) : (
        <>
          <p className="card__body">{truncate(entry.content, 220)}</p>
          {entry.comment ? (
            <p className="card__meta">Комментарий: {truncate(entry.comment, 120)}</p>
          ) : null}
        </>
      )}
      <p className="card__meta">
        {source ? `${source.title}${source.author ? `, ${source.author}` : ''}` : 'Без источника'}
        {entry.page ? ` · стр. ${entry.page}` : ''}
        {entry.position ? ` · ${entry.position}` : ''}
        {' · '}
        {formatShortDate(entry.updatedAt)}
      </p>
      {tags.length > 0 ? (
        <div className="chip-row">
          {tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} />
          ))}
        </div>
      ) : null}
    </Link>
  )
}