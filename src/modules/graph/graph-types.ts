import type { Entry, EntryLink, Source, Tag } from '@/services/db/types'
import type { SimilarityPreset } from './graph-text-similarity'

export type GraphNodeType = 'source' | 'excerpt' | 'note' | 'tag'

export type GraphEdgeType =
  | 'source-entry'
  | 'entry-tag'
  | 'entry-link'
  | 'same-tag'
  | 'similar-text'
  | 'same-author'
  | 'same-source'

export type GraphNode = {
  id: string
  type: GraphNodeType
  label: string
  subtitle?: string
  entityId: string
  entityType: GraphNodeType
  weight: number
}

export type GraphEdge = {
  id: string
  source: string
  target: string
  type: GraphEdgeType
  label?: string
  weight?: number
  inferred?: boolean
  reason?: string
}

export type GraphStats = {
  nodeCount: number
  edgeCount: number
  truncated: boolean
  totalNodesBeforeTruncate: number
  emptyReason: 'no-data' | 'filters' | null
  structuralEdges: number
  manualEdges: number
  inferredEdges: number
  similaritySkipped: boolean
  sourcesCount: number
  excerptsCount: number
  notesCount: number
  tagsCount: number
}

export type KnowledgeGraphResult = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  stats: GraphStats
}

export type KnowledgeGraphInput = {
  sources: Source[]
  entries: Entry[]
  tags: Tag[]
  links: EntryLink[]
}

export type GraphFilterOptions = {
  showSources: boolean
  showExcerpts: boolean
  showNotes: boolean
  showTags: boolean
  searchQuery: string
  tagId: string | null
  showStructural: boolean
  showManual: boolean
  showSameTag: boolean
  showSimilarText: boolean
  showSameAuthor: boolean
  showSameSource: boolean
  similarityPreset: SimilarityPreset
  maxNodes?: number
}

export const GRAPH_MAX_NODES_DEFAULT = 200

export const DEFAULT_GRAPH_FILTER_OPTIONS: Omit<GraphFilterOptions, 'searchQuery' | 'tagId'> = {
  showSources: true,
  showExcerpts: true,
  showNotes: true,
  showTags: true,
  showStructural: true,
  showManual: true,
  showSameTag: true,
  showSimilarText: true,
  showSameAuthor: true,
  showSameSource: false,
  similarityPreset: 'normal',
}

export function graphNodeIdForSource(sourceId: string): string {
  return `source:${sourceId}`
}

export function graphNodeIdForEntry(entryId: string): string {
  return `entry:${entryId}`
}

export function graphNodeIdForTag(tagId: string): string {
  return `tag:${tagId}`
}