import type { Entry } from '@/services/db/types'

const STOP_WORDS = new Set(
  `
  the and for with that this from are was were have has had not but you your they their them
  what when where which while will would could should about into than then also just only very
  more most some such each other another over under after before between through during above
  and в во на не что это как для по из к с со от до при без же ли бы или если уже еще ещё
  они она его её их нас вам нам тем тот та те это той том все всё всего когда где кто чем
  `.split(/\s+/),
)

export type SimilarityPreset = 'strict' | 'normal' | 'wide'

export const SIMILARITY_THRESHOLD: Record<SimilarityPreset, number> = {
  strict: 0.35,
  normal: 0.25,
  wide: 0.15,
}

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function tokenize(normalized: string): string[] {
  if (!normalized) {
    return []
  }
  return normalized.split(' ').filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
}

export function entrySignificantWords(entry: Entry): Set<string> {
  const parts = [entry.title ?? '', entry.content, entry.comment ?? ''].join(' ')
  const tokens = tokenize(normalizeText(parts))
  return new Set(tokens)
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) {
    return 0
  }
  let intersection = 0
  for (const w of a) {
    if (b.has(w)) {
      intersection += 1
    }
  }
  const union = a.size + b.size - intersection
  return union === 0 ? 0 : intersection / union
}

export function pairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`
}

export type SimilarPair = {
  entryIdA: string
  entryIdB: string
  similarity: number
}

export function getTopSimilarEntryPairs(
  entries: Entry[],
  threshold: number,
  maxPerEntry: number,
  maxTotal: number,
): SimilarPair[] {
  if (entries.length > 300) {
    return []
  }

  const wordsById = new Map<string, Set<string>>()
  for (const entry of entries) {
    wordsById.set(entry.id, entrySignificantWords(entry))
  }

  const perEntryCount = new Map<string, number>()
  const pairs: SimilarPair[] = []

  for (let i = 0; i < entries.length; i++) {
    const a = entries[i]!
    const setA = wordsById.get(a.id)!
    if (setA.size < 5) {
      continue
    }
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j]!
      const setB = wordsById.get(b.id)!
      if (setB.size < 5) {
        continue
      }
      const sim = jaccardSimilarity(setA, setB)
      if (sim < threshold) {
        continue
      }
      const ca = perEntryCount.get(a.id) ?? 0
      const cb = perEntryCount.get(b.id) ?? 0
      if (ca >= maxPerEntry || cb >= maxPerEntry) {
        continue
      }
      pairs.push({ entryIdA: a.id, entryIdB: b.id, similarity: sim })
      perEntryCount.set(a.id, ca + 1)
      perEntryCount.set(b.id, cb + 1)
      if (pairs.length >= maxTotal) {
        return pairs
      }
    }
  }

  return pairs
}