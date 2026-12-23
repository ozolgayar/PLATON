import { Link } from 'react-router-dom'
import type { GraphListSection } from './graph-adapter'

function entryHref(type: 'excerpt' | 'note', id: string): string {
  return type === 'note' ? `/notes/${id}` : `/excerpts/${id}`
}

type GraphLinksListProps = {
  sections: GraphListSection[]
  emptyMessage: string
}

export function GraphLinksList({ sections, emptyMessage }: GraphLinksListProps) {
  if (sections.length === 0) {
    return <p className="graph-links-list__empty">{emptyMessage}</p>
  }

  return (
    <div className="graph-links-list">
      {sections.map((section) => {
        if (section.kind === 'source') {
          return (
            <section key={`source-${section.sourceId}`} className="graph-links-list__block">
              <h3 className="graph-links-list__heading">
                <Link to={`/sources/${section.sourceId}`}>{section.title}</Link>
              </h3>
              <p className="graph-links-list__kind">Источник → записи</p>
              <ul className="graph-links-list__items">
                {section.entries.map((e) => (
                  <li key={e.id}>
                    <Link to={entryHref(e.type, e.id)}>
                      {e.type === 'note' ? 'Заметка' : 'Фрагмент'}: {e.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        }
        if (section.kind === 'tag') {
          return (
            <section key={`tag-${section.tagId}`} className="graph-links-list__block">
              <h3 className="graph-links-list__heading">
                <Link to={`/tags/${section.tagId}`}>#{section.name}</Link>
              </h3>
              <p className="graph-links-list__kind">Тег → записи</p>
              <ul className="graph-links-list__items">
                {section.entries.map((e) => (
                  <li key={e.id}>
                    <Link to={entryHref(e.type, e.id)}>{e.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        }
        return (
          <section key={`entry-${section.entryId}`} className="graph-links-list__block">
            <h3 className="graph-links-list__heading">
              <Link to={entryHref(section.type, section.entryId)}>{section.label}</Link>
            </h3>
            <p className="graph-links-list__kind">
              {section.type === 'note' ? 'Заметка' : 'Фрагмент'}
            </p>
            {section.sourceTitle ? (
              <p className="graph-links-list__meta">Источник: {section.sourceTitle}</p>
            ) : null}
            {section.tags.length > 0 ? (
              <p className="graph-links-list__meta">Теги: {section.tags.join(', ')}</p>
            ) : null}
            {section.links.length > 0 ? (
              <ul className="graph-links-list__items">
                {section.links.map((l) => (
                  <li key={l.id}>
                    <Link to={entryHref(l.type, l.id)}>↔ {l.label}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}