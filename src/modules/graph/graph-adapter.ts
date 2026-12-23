import type { Entry, Source, Tag } from '@/services/db/types'
import { pairKey } from './graph-text-similarity'
import {
  buildSmartEdges,
  isInferredEdge,
  isManualEdge,
  isStructuralEdge,
} from './graph-smart-links'
import {
  GRAPH_MAX_NODES_DEFAULT,
  graphNodeIdForEntry,
  graphNodeIdForSource,
  graphNodeIdForTag,
  type GraphEdge,
  type GraphFilterOptions,
  type GraphNode,
  type GraphNodeType,
  type GraphStats,
  type KnowledgeGraphInput,
  type KnowledgeGraphResult,
} from './graph-types'

export function truncateLabel(text: string, max = 48): string {
  const trimmed = text.replace(/\s+/g, ' ').trim()
  if (trimmed.length <= max) {
    return trimmed
  }
  return `${trimmed.slice(0, max - 1)}…`
}

function entryNodeType(entry: Entry): Exclude<GraphNodeType, 'source' | 'tag'> {
  return entry.type === 'note' ? 'note' : 'excerpt'
}

function entryLabel(entry: Entry): string {
  if (entry.type === 'note' && entry.title?.trim()) {
    return truncateLabel(entry.title)
  }
  return truncateLabel(entry.content)
}

function entrySubtitle(entry: Entry): string | undefined {
  if (entry.type === 'excerpt' && entry.page?.trim()) {
    return `стр. ${entry.page}`
  }
  if (entry.type === 'note') {
    return 'Заметка'
  }
  return 'Фрагмент'
}

function normalizeSearch(q: string): string {
  return q.trim().toLowerCase()
}

function nodeMatchesSearch(
  node: GraphNode,
  q: string,
  sourcesById: Map<string, Source>,
  entriesById: Map<string, Entry>,
  tagsById: Map<string, Tag>,
): boolean {
  if (!q) {
    return true
  }
  const haystack: string[] = [node.label.toLowerCase()]
  if (node.subtitle) {
    haystack.push(node.subtitle.toLowerCase())
  }
  if (node.type === 'source') {
    const s = sourcesById.get(node.entityId)
    if (s?.author) {
      haystack.push(s.author.toLowerCase())
    }
  }
  if (node.type === 'excerpt' || node.type === 'note') {
    const e = entriesById.get(node.entityId)
    if (e?.title) {
      haystack.push(e.title.toLowerCase())
    }
    if (e?.content) {
      haystack.push(e.content.toLowerCase())
    }
    if (e?.comment) {
      haystack.push(e.comment.toLowerCase())
    }
  }
  if (node.type === 'tag') {
    const t = tagsById.get(node.entityId)
    if (t?.name) {
      haystack.push(t.name.toLowerCase())
    }
  }
  return haystack.some((part) => part.includes(q))
}

function buildBaseGraph(input: KnowledgeGraphInput): {
  nodes: Map<string, GraphNode>
  edges: GraphEdge[]
} {
  const nodes = new Map<string, GraphNode>()
  const edges: GraphEdge[] = []
  const tagsById = new Map(input.tags.map((t) => [t.id, t]))

  for (const source of input.sources) {
    const id = graphNodeIdForSource(source.id)
    nodes.set(id, {
      id,
      type: 'source',
      label: truncateLabel(source.title, 40),
      subtitle: source.author?.trim() || undefined,
      entityId: source.id,
      entityType: 'source',
      weight: 0,
    })
  }

  for (const entry of input.entries) {
    const type = entryNodeType(entry)
    const id = graphNodeIdForEntry(entry.id)
    nodes.set(id, {
      id,
      type,
      label: entryLabel(entry),
      subtitle: entrySubtitle(entry),
      entityId: entry.id,
      entityType: type,
      weight: 0,
    })

    if (entry.sourceId) {
      const sourceNodeId = graphNodeIdForSource(entry.sourceId)
      if (nodes.has(sourceNodeId)) {
        edges.push({
          id: `source-entry:${entry.sourceId}:${entry.id}`,
          source: sourceNodeId,
          target: id,
          type: 'source-entry',
        })
      }
    }

    for (const tagId of entry.tagIds) {
      const tag = tagsById.get(tagId)
      if (!tag) {
        continue
      }
      const tagNodeId = graphNodeIdForTag(tagId)
      if (!nodes.has(tagNodeId)) {
        nodes.set(tagNodeId, {
          id: tagNodeId,
          type: 'tag',
          label: `#${truncateLabel(tag.name, 22)}`,
          entityId: tagId,
          entityType: 'tag',
          weight: 0,
        })
      }
      edges.push({
        id: `entry-tag:${entry.id}:${tagId}`,
        source: id,
        target: tagNodeId,
        type: 'entry-tag',
      })
    }
  }

  for (const link of input.links) {
    const from = graphNodeIdForEntry(link.sourceEntryId)
    const to = graphNodeIdForEntry(link.targetEntryId)
    if (!nodes.has(from) || !nodes.has(to)) {
      continue
    }
    edges.push({
      id: `entry-link:${link.id}`,
      source: from,
      target: to,
      type: 'entry-link',
      label: link.relationType,
      inferred: false,
      reason: 'Ручная связь',
    })
  }

  return { nodes, edges }
}

function appendSmartEdges(
  input: KnowledgeGraphInput,
  nodes: Map<string, GraphNode>,
  edges: GraphEdge[],
  options: GraphFilterOptions,
): GraphEdge[] {
  const manualEntryPairs = new Set<string>()
  for (const link of input.links) {
    manualEntryPairs.add(pairKey(link.sourceEntryId, link.targetEntryId))
  }

  const entryIdsInGraph = new Set<string>()
  const sourceIdsInGraph = new Set<string>()
  for (const node of nodes.values()) {
    if (node.type === 'excerpt' || node.type === 'note') {
      entryIdsInGraph.add(node.id)
    }
    if (node.type === 'source') {
      sourceIdsInGraph.add(node.id)
    }
  }

  const smart = buildSmartEdges(
    input.entries,
    input.sources,
    input.tags,
    entryIdsInGraph,
    sourceIdsInGraph,
    manualEntryPairs,
    {
      showSameTag: options.showSameTag,
      showSimilarText: options.showSimilarText,
      showSameAuthor: options.showSameAuthor,
      showSameSource: options.showSameSource,
      similarityPreset: options.similarityPreset,
      manualEntryPairs,
    },
  )

  return edges.concat(smart)
}

function recomputeNodeWeights(nodes: Map<string, GraphNode>, edges: GraphEdge[]): void {
  for (const node of nodes.values()) {
    node.weight = 0
  }
  for (const edge of edges) {
    const a = nodes.get(edge.source)
    const b = nodes.get(edge.target)
    if (a) {
      a.weight += 1
    }
    if (b) {
      b.weight += 1
    }
  }
}

function applyEdgeTypeFilters(edges: GraphEdge[], options: GraphFilterOptions): GraphEdge[] {
  return edges.filter((edge) => {
    if (isStructuralEdge(edge.type)) {
      return options.showStructural
    }
    if (isManualEdge(edge.type)) {
      return options.showManual
    }
    if (isInferredEdge(edge)) {
      switch (edge.type) {
        case 'same-tag':
          return options.showSameTag
        case 'similar-text':
          return options.showSimilarText
        case 'same-author':
          return options.showSameAuthor
        case 'same-source':
          return options.showSameSource
        default:
          return true
      }
    }
    return true
  })
}

function applyTypeFilters(
  nodes: Map<string, GraphNode>,
  edges: GraphEdge[],
  options: GraphFilterOptions,
): { nodes: Map<string, GraphNode>; edges: GraphEdge[] } {
  const allowed = new Set<string>()
  for (const node of nodes.values()) {
    if (node.type === 'source' && !options.showSources) {
      continue
    }
    if (node.type === 'excerpt' && !options.showExcerpts) {
      continue
    }
    if (node.type === 'note' && !options.showNotes) {
      continue
    }
    if (node.type === 'tag' && !options.showTags) {
      continue
    }
    allowed.add(node.id)
  }

  let nextEdges = edges.filter((e) => allowed.has(e.source) && allowed.has(e.target))
  const connected = new Set<string>()
  for (const e of nextEdges) {
    connected.add(e.source)
    connected.add(e.target)
  }
  for (const id of allowed) {
    connected.add(id)
  }

  const nextNodes = new Map<string, GraphNode>()
  for (const id of connected) {
    const node = nodes.get(id)
    if (node && allowed.has(id)) {
      nextNodes.set(id, node)
    }
  }

  nextEdges = nextEdges.filter((e) => nextNodes.has(e.source) && nextNodes.has(e.target))
  return { nodes: nextNodes, edges: nextEdges }
}

function applyTagFilter(
  nodes: Map<string, GraphNode>,
  edges: GraphEdge[],
  tagId: string | null,
): { nodes: Map<string, GraphNode>; edges: GraphEdge[] } {
  if (!tagId) {
    return { nodes, edges }
  }
  const tagNodeId = graphNodeIdForTag(tagId)
  const keep = new Set<string>()
  if (nodes.has(tagNodeId)) {
    keep.add(tagNodeId)
  }
  for (const e of edges) {
    if (e.type === 'entry-tag' && (e.source === tagNodeId || e.target === tagNodeId)) {
      keep.add(e.source)
      keep.add(e.target)
    }
  }
  for (const e of edges) {
    if (e.type === 'source-entry' && keep.has(e.target)) {
      keep.add(e.source)
    }
  }
  const entryEdgeTypes = new Set([
    'entry-link',
    'same-tag',
    'similar-text',
    'same-source',
  ])
  for (const e of edges) {
    if (entryEdgeTypes.has(e.type) && (keep.has(e.source) || keep.has(e.target))) {
      keep.add(e.source)
      keep.add(e.target)
    }
  }

  const nextNodes = new Map<string, GraphNode>()
  for (const id of keep) {
    const n = nodes.get(id)
    if (n) {
      nextNodes.set(id, n)
    }
  }
  const nextEdges = edges.filter((e) => keep.has(e.source) && keep.has(e.target))
  return { nodes: nextNodes, edges: nextEdges }
}

function applySearchFilter(
  nodes: Map<string, GraphNode>,
  edges: GraphEdge[],
  searchQuery: string,
  input: KnowledgeGraphInput,
): { nodes: Map<string, GraphNode>; edges: GraphEdge[]; searchMatchIds: Set<string> } {
  const q = normalizeSearch(searchQuery)
  const searchMatchIds = new Set<string>()
  if (!q) {
    return { nodes, edges, searchMatchIds }
  }

  const sourcesById = new Map(input.sources.map((s) => [s.id, s]))
  const entriesById = new Map(input.entries.map((e) => [e.id, e]))
  const tagsById = new Map(input.tags.map((t) => [t.id, t]))

  const direct = new Set<string>()
  for (const node of nodes.values()) {
    if (nodeMatchesSearch(node, q, sourcesById, entriesById, tagsById)) {
      direct.add(node.id)
      searchMatchIds.add(node.id)
    }
  }

  const keep = new Set(direct)
  for (const e of edges) {
    if (direct.has(e.source) || direct.has(e.target)) {
      keep.add(e.source)
      keep.add(e.target)
    }
  }

  const nextNodes = new Map<string, GraphNode>()
  for (const id of keep) {
    const n = nodes.get(id)
    if (n) {
      nextNodes.set(id, n)
    }
  }
  const nextEdges = edges.filter((e) => keep.has(e.source) && keep.has(e.target))
  return { nodes: nextNodes, edges: nextEdges, searchMatchIds }
}

function truncateGraph(
  nodes: Map<string, GraphNode>,
  edges: GraphEdge[],
  maxNodes: number,
): { nodes: Map<string, GraphNode>; edges: GraphEdge[]; truncated: boolean } {
  if (nodes.size <= maxNodes) {
    return { nodes, edges, truncated: false }
  }
  const ranked = [...nodes.values()].sort((a, b) => {
    if (b.weight !== a.weight) {
      return b.weight - a.weight
    }
    return a.label.localeCompare(b.label, 'ru')
  })
  const keepIds = new Set(ranked.slice(0, maxNodes).map((n) => n.id))
  const nextNodes = new Map<string, GraphNode>()
  for (const id of keepIds) {
    const n = nodes.get(id)
    if (n) {
      nextNodes.set(id, n)
    }
  }
  const nextEdges = edges.filter((e) => keepIds.has(e.source) && keepIds.has(e.target))
  return { nodes: nextNodes, edges: nextEdges, truncated: true }
}

function countStats(input: KnowledgeGraphInput, edges: GraphEdge[]): Omit<GraphStats, 'nodeCount' | 'edgeCount' | 'truncated' | 'totalNodesBeforeTruncate' | 'emptyReason'> {
  let structural = 0
  let manual = 0
  let inferred = 0
  for (const e of edges) {
    if (isManualEdge(e.type)) {
      manual += 1
    } else if (isInferredEdge(e)) {
      inferred += 1
    } else if (isStructuralEdge(e.type)) {
      structural += 1
    }
  }
  return {
    structuralEdges: structural,
    manualEdges: manual,
    inferredEdges: inferred,
    similaritySkipped: input.entries.length > 300,
    sourcesCount: input.sources.length,
    excerptsCount: input.entries.filter((e) => e.type === 'excerpt').length,
    notesCount: input.entries.filter((e) => e.type === 'note').length,
    tagsCount: input.tags.length,
  }
}

function emptyStats(emptyReason: GraphStats['emptyReason'], input: KnowledgeGraphInput): GraphStats {
  const base = countStats(input, [])
  return {
    nodeCount: 0,
    edgeCount: 0,
    truncated: false,
    totalNodesBeforeTruncate: 0,
    emptyReason,
    ...base,
  }
}

export function buildKnowledgeGraph(
  input: KnowledgeGraphInput,
  options: GraphFilterOptions,
): KnowledgeGraphResult & { searchMatchIds: Set<string> } {
  const maxNodes = options.maxNodes ?? GRAPH_MAX_NODES_DEFAULT
  const structural = buildBaseGraph(input)
  let { nodes, edges } = structural
  edges = appendSmartEdges(input, nodes, edges, options)
  recomputeNodeWeights(nodes, edges)
  edges = applyEdgeTypeFilters(edges, options)

  const hasAnyData =
    input.sources.length > 0 || input.entries.length > 0 || input.tags.length > 0
  if (!hasAnyData) {
    return {
      nodes: [],
      edges: [],
      searchMatchIds: new Set(),
      stats: emptyStats('no-data', input),
    }
  }

  ;({ nodes, edges } = applyTypeFilters(nodes, edges, options))
  ;({ nodes, edges } = applyTagFilter(nodes, edges, options.tagId))
  const searchResult = applySearchFilter(nodes, edges, options.searchQuery, input)
  nodes = searchResult.nodes
  edges = searchResult.edges

  if (nodes.size === 0) {
    return {
      nodes: [],
      edges: [],
      searchMatchIds: searchResult.searchMatchIds,
      stats: emptyStats('filters', input),
    }
  }

  const totalBefore = nodes.size
  const truncatedResult = truncateGraph(nodes, edges, maxNodes)
  nodes = truncatedResult.nodes
  edges = truncatedResult.edges
  const meta = countStats(input, edges)

  return {
    nodes: [...nodes.values()],
    edges,
    searchMatchIds: searchResult.searchMatchIds,
    stats: {
      nodeCount: nodes.size,
      edgeCount: edges.length,
      truncated: truncatedResult.truncated,
      totalNodesBeforeTruncate: totalBefore,
      emptyReason: null,
      ...meta,
    },
  }
}

export type GraphListSection =
  | {
      kind: 'source'
      sourceId: string
      title: string
      entries: { id: string; type: 'excerpt' | 'note'; label: string }[]
    }
  | {
      kind: 'tag'
      tagId: string
      name: string
      entries: { id: string; type: 'excerpt' | 'note'; label: string }[]
    }
  | {
      kind: 'entry'
      entryId: string
      type: 'excerpt' | 'note'
      label: string
      sourceTitle?: string
      tags: string[]
      links: { id: string; type: 'excerpt' | 'note'; label: string }[]
    }

export function buildGraphLinksList(input: KnowledgeGraphInput): GraphListSection[] {
  const sections: GraphListSection[] = []
  const sourcesById = new Map(input.sources.map((s) => [s.id, s]))
  const tagsById = new Map(input.tags.map((t) => [t.id, t]))
  const entriesById = new Map(input.entries.map((e) => [e.id, e]))

  for (const source of input.sources) {
    const related = input.entries.filter((e) => e.sourceId === source.id)
    if (related.length === 0) {
      continue
    }
    sections.push({
      kind: 'source',
      sourceId: source.id,
      title: source.title,
      entries: related.map((e) => ({
        id: e.id,
        type: e.type,
        label: entryLabel(e),
      })),
    })
  }

  for (const tag of input.tags) {
    const related = input.entries.filter((e) => e.tagIds.includes(tag.id))
    if (related.length === 0) {
      continue
    }
    sections.push({
      kind: 'tag',
      tagId: tag.id,
      name: tag.name,
      entries: related.map((e) => ({
        id: e.id,
        type: e.type,
        label: entryLabel(e),
      })),
    })
  }

  for (const entry of input.entries) {
    const links: { id: string; type: 'excerpt' | 'note'; label: string }[] = []
    for (const link of input.links) {
      let otherId: string | null = null
      if (link.sourceEntryId === entry.id) {
        otherId = link.targetEntryId
      } else if (link.targetEntryId === entry.id) {
        otherId = link.sourceEntryId
      }
      if (!otherId) {
        continue
      }
      const other = entriesById.get(otherId)
      if (other) {
        links.push({ id: other.id, type: other.type, label: entryLabel(other) })
      }
    }
    if (entry.tagIds.length === 0 && !entry.sourceId && links.length === 0) {
      continue
    }
    sections.push({
      kind: 'entry',
      entryId: entry.id,
      type: entry.type,
      label: entryLabel(entry),
      sourceTitle: entry.sourceId ? sourcesById.get(entry.sourceId)?.title : undefined,
      tags: entry.tagIds.map((id) => tagsById.get(id)?.name ?? id),
      links,
    })
  }

  return sections
}