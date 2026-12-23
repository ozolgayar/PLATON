import type { Entry, Source, Tag } from '@/services/db/types'
import {
  graphNodeIdForEntry,
  graphNodeIdForSource,
  type GraphEdge,
} from './graph-types'
import {
  getTopSimilarEntryPairs,
  pairKey,
  SIMILARITY_THRESHOLD,
  type SimilarityPreset,
} from './graph-text-similarity'

const MAX_TAG_CLIQUE = 30
const MAX_SOURCE_CLIQUE = 15
const MAX_SMART_TOTAL = 500
const MAX_SIMILAR_PER_ENTRY = 3

export function normalizeAuthor(author: string): string {
  return author.trim().toLowerCase().replace(/\s+/g, ' ')
}

function orderedEntryNodes(idA: string, idB: string): [string, string] {
  const na = graphNodeIdForEntry(idA)
  const nb = graphNodeIdForEntry(idB)
  return na < nb ? [na, nb] : [nb, na]
}

export type SmartLinkOptions = {
  showSameTag: boolean
  showSimilarText: boolean
  showSameAuthor: boolean
  showSameSource: boolean
  similarityPreset: SimilarityPreset
  manualEntryPairs: Set<string>
}

export function buildSameTagEdges(
  entries: Entry[],
  tagsById: Map<string, Tag>,
  entryIdsInGraph: Set<string>,
  manualEntryPairs: Set<string>,
): GraphEdge[] {
  const edges: GraphEdge[] = []
  const byTag = new Map<string, string[]>()

  for (const entry of entries) {
    if (!entryIdsInGraph.has(graphNodeIdForEntry(entry.id))) {
      continue
    }
    for (const tagId of entry.tagIds) {
      const list = byTag.get(tagId) ?? []
      list.push(entry.id)
      byTag.set(tagId, list)
    }
  }

  const seen = new Set<string>()

  for (const [, entryIds] of byTag) {
    if (entryIds.length > MAX_TAG_CLIQUE) {
      continue
    }
    for (let i = 0; i < entryIds.length; i++) {
      for (let j = i + 1; j < entryIds.length; j++) {
        const idA = entryIds[i]!
        const idB = entryIds[j]!
        const pair = pairKey(idA, idB)
        if (manualEntryPairs.has(pair) || seen.has(pair)) {
          continue
        }
        seen.add(pair)
        const [source, target] = orderedEntryNodes(idA, idB)
        const common = intersectTags(
          entries.find((e) => e.id === idA)?.tagIds ?? [],
          entries.find((e) => e.id === idB)?.tagIds ?? [],
          tagsById,
        )
        edges.push({
          id: `same-tag:${pair}`,
          source,
          target,
          type: 'same-tag',
          inferred: true,
          weight: common.length,
          reason: `Общие теги: ${common.join(', ')}`,
        })
      }
    }
  }
  return edges
}

function intersectTags(a: string[], b: string[], tagsById: Map<string, Tag>): string[] {
  const setB = new Set(b)
  const names: string[] = []
  for (const id of a) {
    if (setB.has(id)) {
      names.push(tagsById.get(id)?.name ?? id)
    }
  }
  return names
}

export function buildSimilarTextEdges(
  entries: Entry[],
  entryIdsInGraph: Set<string>,
  preset: SimilarityPreset,
  manualEntryPairs: Set<string>,
): GraphEdge[] {
  const inGraph = entries.filter((e) => entryIdsInGraph.has(graphNodeIdForEntry(e.id)))
  const threshold = SIMILARITY_THRESHOLD[preset]
  const pairs = getTopSimilarEntryPairs(
    inGraph,
    threshold,
    MAX_SIMILAR_PER_ENTRY,
    MAX_SMART_TOTAL,
  )
  const edges: GraphEdge[] = []

  for (const { entryIdA, entryIdB, similarity } of pairs) {
    const pair = pairKey(entryIdA, entryIdB)
    if (manualEntryPairs.has(pair)) {
      continue
    }
    const [source, target] = orderedEntryNodes(entryIdA, entryIdB)
    const pct = Math.round(similarity * 100)
    edges.push({
      id: `similar-text:${pair}`,
      source,
      target,
      type: 'similar-text',
      inferred: true,
      weight: similarity,
      reason: `Похожий текст: ${pct}% совпадения значимых слов`,
    })
  }
  return edges
}

export function buildSameAuthorEdges(
  sources: Source[],
  sourceIdsInGraph: Set<string>,
): GraphEdge[] {
  const byAuthor = new Map<string, Source[]>()

  for (const source of sources) {
    const raw = source.author?.trim()
    if (!raw) {
      continue
    }
    const key = normalizeAuthor(raw)
    if (!key) {
      continue
    }
    if (!sourceIdsInGraph.has(graphNodeIdForSource(source.id))) {
      continue
    }
    const list = byAuthor.get(key) ?? []
    list.push(source)
    byAuthor.set(key, list)
  }

  const edges: GraphEdge[] = []
  const seen = new Set<string>()

  for (const [, group] of byAuthor) {
    if (group.length < 2) {
      continue
    }
    const authorLabel = group[0]!.author!.trim()
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = graphNodeIdForSource(group[i]!.id)
        const b = graphNodeIdForSource(group[j]!.id)
        const key = a < b ? `${a}|${b}` : `${b}|${a}`
        if (seen.has(key)) {
          continue
        }
        seen.add(key)
        edges.push({
          id: `same-author:${key}`,
          source: a < b ? a : b,
          target: a < b ? b : a,
          type: 'same-author',
          inferred: true,
          weight: 1,
          reason: `Один автор: ${authorLabel}`,
        })
      }
    }
  }
  return edges
}

export function buildSameSourceEdges(
  entries: Entry[],
  sourcesById: Map<string, Source>,
  entryIdsInGraph: Set<string>,
  manualEntryPairs: Set<string>,
): GraphEdge[] {
  const bySource = new Map<string, string[]>()

  for (const entry of entries) {
    if (!entry.sourceId) {
      continue
    }
    if (!entryIdsInGraph.has(graphNodeIdForEntry(entry.id))) {
      continue
    }
    const list = bySource.get(entry.sourceId) ?? []
    list.push(entry.id)
    bySource.set(entry.sourceId, list)
  }

  const edges: GraphEdge[] = []
  const seen = new Set<string>()

  for (const [sourceId, entryIds] of bySource) {
    if (entryIds.length > MAX_SOURCE_CLIQUE) {
      continue
    }
    const title = sourcesById.get(sourceId)?.title ?? 'источник'
    for (let i = 0; i < entryIds.length; i++) {
      for (let j = i + 1; j < entryIds.length; j++) {
        const pair = pairKey(entryIds[i]!, entryIds[j]!)
        if (manualEntryPairs.has(pair) || seen.has(pair)) {
          continue
        }
        seen.add(pair)
        const [source, target] = orderedEntryNodes(entryIds[i]!, entryIds[j]!)
        edges.push({
          id: `same-source:${pair}`,
          source,
          target,
          type: 'same-source',
          inferred: true,
          weight: 1,
          reason: `Один источник: ${title}`,
        })
      }
    }
  }
  return edges
}

export function buildSmartEdges(
  entries: Entry[],
  sources: Source[],
  tags: Tag[],
  entryIdsInGraph: Set<string>,
  sourceIdsInGraph: Set<string>,
  manualEntryPairs: Set<string>,
  options: SmartLinkOptions,
): GraphEdge[] {
  const tagsById = new Map(tags.map((t) => [t.id, t]))
  const sourcesById = new Map(sources.map((s) => [s.id, s]))
  let all: GraphEdge[] = []

  if (options.showSameTag) {
    all = all.concat(
      buildSameTagEdges(entries, tagsById, entryIdsInGraph, manualEntryPairs),
    )
  }
  if (options.showSameSource) {
    all = all.concat(
      buildSameSourceEdges(entries, sourcesById, entryIdsInGraph, manualEntryPairs),
    )
  }
  if (options.showSameAuthor) {
    all = all.concat(buildSameAuthorEdges(sources, sourceIdsInGraph))
  }
  if (options.showSimilarText) {
    all = all.concat(
      buildSimilarTextEdges(entries, entryIdsInGraph, options.similarityPreset, manualEntryPairs),
    )
  }

  if (all.length > MAX_SMART_TOTAL) {
    return all
      .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
      .slice(0, MAX_SMART_TOTAL)
  }
  return all
}

export function isStructuralEdge(type: GraphEdge['type']): boolean {
  return type === 'source-entry' || type === 'entry-tag'
}

export function isManualEdge(type: GraphEdge['type']): boolean {
  return type === 'entry-link'
}

export function isInferredEdge(edge: GraphEdge): boolean {
  return Boolean(edge.inferred) || edge.type === 'same-tag' || edge.type === 'similar-text' || edge.type === 'same-author' || edge.type === 'same-source'
}