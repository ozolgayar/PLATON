import { Link } from 'react-router-dom'
import { formatShortDate, sourceTypeLabel } from '@/shared/lib/format'
import type { Source } from '@/services/db/types'

interface SourceCardProps {
  source: Source
  excerptCount: number
}

export function SourceCard({ source, excerptCount }: SourceCardProps) {
  return (
    <Link to={`/sources/${source.id}`} className="card card--interactive" style={{ textDecoration: 'none', color: 'inherit' }}>
      <h2 className="card__title">{source.title}</h2>
      <p className="card__meta">
        {source.author ? `${source.author} · ` : ''}
        {sourceTypeLabel(source.type)}
        {source.publicationYear != null ? ` · ${source.publicationYear}` : ''}
      </p>
      {source.description ? <p className="card__body">{source.description}</p> : null}
      <p className="card__meta">
        {excerptCount} фрагм. · обновлено {formatShortDate(source.updatedAt)}
      </p>
    </Link>
  )
}