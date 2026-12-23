import type { GraphNodeType } from './graph-types'

export function routeForGraphEntity(type: GraphNodeType, entityId: string): string | null {
  switch (type) {
    case 'source':
      return `/sources/${entityId}`
    case 'excerpt':
      return `/excerpts/${entityId}`
    case 'note':
      return `/notes/${entityId}`
    case 'tag':
      return `/tags/${entityId}`
    default: {
      const _exhaustive: never = type
      return _exhaustive
    }
  }
}