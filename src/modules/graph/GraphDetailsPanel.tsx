import { Link } from 'react-router-dom'
import type { Entry, Source, Tag } from '@/services/db/types'
import {
  isInferredEdge,
  isManualEdge,
  isStructuralEdge,
} from './graph-smart-links'
import type { GraphEdge, GraphNode, GraphStats } from './graph-types'
import { routeForGraphEntity } from './graph-routes'

type GraphDetailsPanelProps = {
  stats: GraphStats
  node: GraphNode | null
  edges: GraphEdge[]
  nodeById: Map<string, GraphNode>
  source?: Source
  entry?: Entry
  tag?: Tag
  entrySource?: Source
  onClose: () => void
  onSelectNode: (nodeId: string) => void
}

function typeLabel(type: GraphNode['type']): string {
  switch (type) {
    case 'source':
      return 'Источник'
    case 'excerpt':
      return 'Фрагмент'
    case 'note':
      return 'Заметка'
    case 'tag':
      return 'Тег'
    default: {
      const _exhaustive: never = type
      return _exhaustive
    }
  }
}

function edgeGroupTitle(kind: 'structural' | 'manual' | 'inferred'): string {
  switch (kind) {
    case 'structural':
      return 'Структурные'
    case 'manual':
      return 'Ручные'
    case 'inferred':
      return 'Умные'
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function GraphDetailsPanel({
  stats,
  node,
  edges,
  nodeById,
  source,
  entry,
  tag,
  entrySource,
  onClose,
  onSelectNode,
}: GraphDetailsPanelProps) {
  if (!node) {
    return (
      <aside className="graph-details">
        <h2 className="graph-details__summary-title">Обзор базы</h2>
        <ul className="graph-details__stats">
          <li>{stats.sourcesCount} источников</li>
          <li>{stats.excerptsCount} фрагментов</li>
          <li>{stats.notesCount} заметок</li>
          <li>{stats.tagsCount} тегов</li>
        </ul>
        <p className="graph-details__summary-meta">
          Связей: {stats.edgeCount} (умных: {stats.inferredEdges}, ручных: {stats.manualEdges})
        </p>
        {stats.similaritySkipped ? (
          <p className="graph-details__hint graph-details__hint--warn">
            Похожий текст отключён — слишком много записей для попарного сравнения.
          </p>
        ) : null}
        <p className="graph-details__hint">Выберите узел на графе, чтобы увидеть связи и причины.</p>
      </aside>
    )
  }

  const href = routeForGraphEntity(node.entityType, node.entityId)
  const preview =
    entry?.content?.replace(/\s+/g, ' ').trim().slice(0, 320) ??
    source?.description?.trim() ??
    ''

  const related = edges.filter((e) => e.source === node.id || e.target === node.id)
  const structural = related.filter((e) => isStructuralEdge(e.type))
  const manual = related.filter((e) => isManualEdge(e.type))
  const inferred = related.filter((e) => isInferredEdge(e))

  const renderEdgeList = (list: GraphEdge[], kind: 'structural' | 'manual' | 'inferred') => {
    if (list.length === 0) {
      return null
    }
    return (
      <section key={kind} className="graph-details__edge-group">
        <p className="graph-details__neighbors-title">{edgeGroupTitle(kind)}</p>
        <ul className="graph-details__edge-list">
          {list.map((edge) => {
            const otherId = edge.source === node.id ? edge.target : edge.source
            const other = nodeById.get(otherId)
            const label = other?.label ?? otherId
            return (
              <li key={edge.id}>
                <button type="button" className="graph-details__edge-btn" onClick={() => onSelectNode(otherId)}>
                  {label}
                </button>
                {edge.reason ? <span className="graph-details__edge-reason">{edge.reason}</span> : null}
              </li>
            )
          })}
        </ul>
      </section>
    )
  }

  return (
    <aside className="graph-details">
      <p className="graph-details__type">{typeLabel(node.type)}</p>
      <h2 className="graph-details__title">{node.label}</h2>
      {node.subtitle ? <p className="graph-details__subtitle">{node.subtitle}</p> : null}
      {source?.author ? <p className="graph-details__meta">Автор: {source.author}</p> : null}
      {entrySource ? <p className="graph-details__meta">Источник: {entrySource.title}</p> : null}
      {tag?.name ? <p className="graph-details__meta">Тег #{tag.name}</p> : null}
      {preview ? <p className="graph-details__preview">{preview}</p> : null}

      {renderEdgeList(structural, 'structural')}
      {renderEdgeList(manual, 'manual')}
      {renderEdgeList(inferred, 'inferred')}

      <div className="graph-details__actions">
        {href ? (
          <Link className="btn btn--primary" to={href}>
            Открыть
          </Link>
        ) : null}
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Закрыть
        </button>
      </div>
    </aside>
  )
}