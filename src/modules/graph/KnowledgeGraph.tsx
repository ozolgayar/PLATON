import cytoscape, { type Core } from 'cytoscape'
import { useEffect, useImperativeHandle, useRef, forwardRef, useState } from 'react'
import type { GraphEdge, GraphNode } from './graph-types'
import {
  applySearchHighlight,
  applySelectionHighlight,
  graphStylesheet,
  graphToCyElements,
} from './graph-cytoscape'
import { resolveGraphLayout, type GraphLayoutMode } from './graph-layout'

export type KnowledgeGraphHandle = {
  fit: () => void
  getCy: () => Core | null
}

type KnowledgeGraphProps = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  selectedNodeId: string | null
  searchMatchIds: Set<string>
  layoutMode: GraphLayoutMode
  onSelectNode: (nodeId: string | null) => void
  onOpenNode?: (nodeId: string) => void
}

export const KnowledgeGraph = forwardRef<KnowledgeGraphHandle, KnowledgeGraphProps>(
  function KnowledgeGraph(
    {
      nodes,
      edges,
      selectedNodeId,
      searchMatchIds,
      layoutMode,
      onSelectNode,
      onOpenNode,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null)
    const cyRef = useRef<Core | null>(null)
    const layoutToken = useRef(0)
    const [tooltip, setTooltip] = useState<string | null>(null)

    useImperativeHandle(ref, () => ({
      fit: () => {
        cyRef.current?.fit(undefined, 52)
      },
      getCy: () => cyRef.current,
    }))

    useEffect(() => {
      if (!containerRef.current) {
        return
      }
      const cy = cytoscape({
        container: containerRef.current,
        style: graphStylesheet,
        wheelSensitivity: 0.22,
        minZoom: 0.15,
        maxZoom: 2.8,
        boxSelectionEnabled: false,
      })
      cyRef.current = cy

      cy.on('tap', 'node', (evt) => {
        onSelectNode(evt.target.id())
      })
      cy.on('dbltap', 'node', (evt) => {
        onOpenNode?.(evt.target.id())
      })
      cy.on('tap', (evt) => {
        if (evt.target === cy) {
          onSelectNode(null)
        }
      })
      cy.on('mouseover', 'node', (evt) => {
        const subtitle = evt.target.data('subtitle') as string
        const label = evt.target.data('label') as string
        setTooltip(subtitle ? `${label} — ${subtitle}` : label)
      })
      cy.on('mouseout', 'node', () => setTooltip(null))
      cy.on('mouseover', 'edge', (evt) => {
        const reason = evt.target.data('reason') as string
        if (reason) {
          setTooltip(reason)
        }
      })
      cy.on('mouseout', 'edge', () => setTooltip(null))

      return () => {
        cy.destroy()
        cyRef.current = null
      }
    }, [onSelectNode, onOpenNode])

    useEffect(() => {
      const cy = cyRef.current
      if (!cy) {
        return
      }
      const elements = graphToCyElements(nodes, edges)
      cy.elements().remove()
      cy.add(elements)

      const token = ++layoutToken.current
      const layout = cy.layout(resolveGraphLayout(layoutMode, nodes.length))
      layout.one('layoutstop', () => {
        if (token !== layoutToken.current) {
          return
        }
        cy.fit(undefined, 52)
      })
      layout.run()
    }, [nodes, edges, layoutMode])

    useEffect(() => {
      const cy = cyRef.current
      if (!cy) {
        return
      }
      applySelectionHighlight(cy, selectedNodeId)
      applySearchHighlight(cy, searchMatchIds)
      if (selectedNodeId) {
        const node = cy.getElementById(selectedNodeId)
        if (node.nonempty()) {
          cy.animate({ center: { eles: node }, duration: 200 })
        }
      }
    }, [selectedNodeId, searchMatchIds, nodes, edges])

    return (
      <div className="knowledge-graph-wrap">
        {tooltip ? <div className="graph-tooltip" role="status">{tooltip}</div> : null}
        <div
          className="knowledge-graph"
          ref={containerRef}
          role="img"
          aria-label="Интерактивный граф связей"
        />
      </div>
    )
  },
)