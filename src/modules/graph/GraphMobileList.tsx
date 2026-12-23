import { Link } from 'react-router-dom'
import { isInferredEdge } from './graph-smart-links'
import type { GraphEdge, GraphNode } from './graph-types'
import { routeForGraphEntity } from './graph-routes'

type GraphMobileListProps = {
  edges: GraphEdge[]
  nodes: GraphNode[]
  emptyMessage: string
}

function nodeHref(node: GraphNode): string | null {
  return routeForGraphEntity(node.entityType, node.entityId)
}

export function GraphMobileList({ edges, nodes, emptyMessage }: GraphMobileListProps) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const inferred = edges.filter((e) => isInferredEdge(e))

  if (inferred.length === 0 && nodes.length === 0) {
    return <p className="graph-links-list__empty">{emptyMessage}</p>
  }

  return (
    <div className="graph-links-list">
      <section className="graph-links-list__block">
        <h3 className="graph-links-list__heading">Умные связи</h3>
        {inferred.length === 0 ? (
          <p className="graph-links-list__meta">Нет умных связей при текущих фильтрах.</p>
        ) : (
          <ul className="graph-links-list__items">
            {inferred.slice(0, 40).map((edge) => {
              const a = byId.get(edge.source)
              const b = byId.get(edge.target)
              if (!a || !b) {
                return null
              }
              const hrefA = nodeHref(a)
              const hrefB = nodeHref(b)
              return (
                <li key={edge.id} className="graph-mobile-link">
                  <p className="graph-mobile-link__pair">
                    {hrefA ? <Link to={hrefA}>{a.label}</Link> : a.label}
                    <span> ↔ </span>
                    {hrefB ? <Link to={hrefB}>{b.label}</Link> : b.label}
                  </p>
                  {edge.reason ? <p className="graph-mobile-link__reason">{edge.reason}</p> : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="graph-links-list__block">
        <h3 className="graph-links-list__heading">Узлы ({nodes.length})</h3>
        <ul className="graph-links-list__items">
          {nodes.slice(0, 50).map((node) => {
            const href = nodeHref(node)
            return (
              <li key={node.id}>
                {href ? <Link to={href}>{node.label}</Link> : node.label}
                <span className="graph-links-list__meta"> — {node.subtitle ?? node.type}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}