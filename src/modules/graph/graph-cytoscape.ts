import type cytoscape from 'cytoscape'
import type { GraphEdge, GraphNode } from './graph-types'
import { isInferredEdge } from './graph-smart-links'

export function graphToCyElements(
  nodes: GraphNode[],
  edges: GraphEdge[],
): cytoscape.ElementDefinition[] {
  const elements: cytoscape.ElementDefinition[] = nodes.map((node) => ({
    group: 'nodes',
    data: {
      id: node.id,
      type: node.type,
      label: node.label,
      subtitle: node.subtitle ?? '',
      entityId: node.entityId,
      entityType: node.entityType,
    },
  }))

  for (const edge of edges) {
    const inferred = isInferredEdge(edge)
    elements.push({
      group: 'edges',
      data: {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        edgeType: edge.type,
        label: edge.label ?? '',
        reason: edge.reason ?? '',
        inferred,
      },
    })
  }
  return elements
}

export const graphStylesheet: cytoscape.StylesheetStyle[] = [
  {
    selector: 'node',
    style: {
      label: 'data(label)',
      'text-valign': 'center',
      'text-halign': 'center',
      'font-size': 12,
      'font-weight': 500,
      'font-family': 'Manrope Variable, Manrope, system-ui, sans-serif',
      color: '#2a2924',
      'text-wrap': 'wrap',
      'text-max-width': '120px',
      'text-margin-y': 2,
      'background-color': '#ebe9e2',
      width: 40,
      height: 40,
      'border-width': 1.5,
      'border-color': '#d5d1c8',
      'overlay-opacity': 0,
      'transition-property': 'border-width, width, height, opacity',
      'transition-duration': 150,
    },
  },
  {
    selector: 'node[type = "source"]',
    style: {
      'background-color': '#e0e3d6',
      'border-color': '#bfc5b0',
      shape: 'round-rectangle',
      width: 72,
      height: 48,
      'font-size': 13,
      'text-max-width': '140px',
    },
  },
  {
    selector: 'node[type = "excerpt"]',
    style: {
      'background-color': '#f2ebe1',
      'border-color': '#dccfbe',
      shape: 'ellipse',
      width: 52,
      height: 52,
    },
  },
  {
    selector: 'node[type = "note"]',
    style: {
      'background-color': '#e6efe3',
      'border-color': '#c4d4bf',
      shape: 'round-rectangle',
      width: 56,
      height: 44,
    },
  },
  {
    selector: 'node[type = "tag"]',
    style: {
      'background-color': '#f4f3ef',
      'border-color': '#ddd9cf',
      shape: 'round-rectangle',
      width: 56,
      height: 28,
      'font-size': 11,
      'text-max-width': '90px',
      color: '#5c5a54',
    },
  },
  {
    selector: 'node.search-match',
    style: {
      'border-width': 2.5,
      'border-color': '#8a9664',
    },
  },
  {
    selector: 'node.selected',
    style: {
      'border-width': 3,
      'border-color': '#6f7d4f',
      width: 62,
      height: 62,
      'z-index': 20,
    },
  },
  {
    selector: 'node.neighbor',
    style: {
      'border-width': 2.5,
      'border-color': '#9aa87a',
      opacity: 1,
    },
  },
  {
    selector: 'node.dimmed',
    style: {
      opacity: 0.22,
    },
  },
  {
    selector: 'node:active',
    style: {
      'overlay-opacity': 0.06,
    },
  },
  {
    selector: 'edge',
    style: {
      width: 1.25,
      'line-color': '#ccc8bd',
      'target-arrow-shape': 'triangle',
      'target-arrow-color': '#ccc8bd',
      'arrow-scale': 0.65,
      'curve-style': 'bezier',
      opacity: 0.9,
    },
  },
  {
    selector: 'edge[edgeType = "source-entry"]',
    style: {
      'line-color': '#c8c4b8',
      width: 1.5,
    },
  },
  {
    selector: 'edge[edgeType = "entry-tag"]',
    style: {
      'line-style': 'dotted',
      width: 1,
      opacity: 0.75,
    },
  },
  {
    selector: 'edge[edgeType = "entry-link"]',
    style: {
      'line-color': '#9aa87a',
      'target-arrow-color': '#9aa87a',
      width: 2.25,
      opacity: 1,
    },
  },
  {
    selector: 'edge[inferred]',
    style: {
      'line-style': 'dashed',
      'line-dash-pattern': [6, 4],
      'target-arrow-shape': 'none',
      opacity: 0.42,
      width: 1,
      'line-color': '#bfb9aa',
    },
  },
  {
    selector: 'edge[edgeType = "similar-text"]',
    style: {
      'line-color': '#c5beb0',
    },
  },
  {
    selector: 'edge[edgeType = "same-tag"]',
    style: {
      'line-color': '#b8c4a8',
    },
  },
  {
    selector: 'edge.highlighted',
    style: {
      width: 2.5,
      'line-color': '#7d8a5c',
      'target-arrow-color': '#7d8a5c',
      opacity: 1,
    },
  },
  {
    selector: 'edge.dimmed',
    style: {
      opacity: 0.12,
    },
  },
]

export function applySelectionHighlight(cy: cytoscape.Core, selectedId: string | null): void {
  cy.nodes().removeClass('selected neighbor dimmed')
  cy.edges().removeClass('highlighted dimmed')

  if (!selectedId) {
    return
  }

  const node = cy.getElementById(selectedId)
  if (!node.nonempty()) {
    return
  }

  node.addClass('selected')
  const neighborhood = node.closedNeighborhood()
  neighborhood.nodes().addClass('neighbor')
  neighborhood.edges().addClass('highlighted')

  cy.nodes().not(neighborhood.nodes()).addClass('dimmed')
  cy.edges().not(neighborhood.edges()).addClass('dimmed')
}

export function applySearchHighlight(cy: cytoscape.Core, matchIds: Set<string>): void {
  if (matchIds.size === 0) {
    return
  }
  for (const id of matchIds) {
    cy.getElementById(id).addClass('search-match')
  }
}