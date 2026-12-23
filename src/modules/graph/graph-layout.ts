import type { LayoutOptions } from 'cytoscape'

export type GraphLayoutMode = 'auto' | 'circle' | 'cose' | 'concentric'

export function resolveGraphLayout(
  mode: GraphLayoutMode,
  nodeCount: number,
): LayoutOptions {
  const resolved =
    mode === 'auto'
      ? nodeCount <= 12
        ? 'circle'
        : nodeCount <= 28
          ? 'concentric'
          : 'cose'
      : mode

  if (resolved === 'circle') {
    return {
      name: 'circle',
      fit: true,
      padding: 56,
      animate: true,
      animationDuration: 420,
    }
  }

  if (resolved === 'concentric') {
    return {
      name: 'concentric',
      fit: true,
      padding: 52,
      animate: true,
      animationDuration: 480,
      minNodeSpacing: 28,
      concentric: (node) => {
        const t = node.data('type') as string
        if (t === 'source') {
          return 10
        }
        if (t === 'excerpt' || t === 'note') {
          return 5
        }
        return 1
      },
      levelWidth: () => 2,
    }
  }

  return {
    name: 'cose',
    fit: true,
    padding: 48,
    animate: true,
    animationDuration: 550,
    nodeRepulsion: () => 12000,
    idealEdgeLength: (edge) => {
      const t = edge.data('edgeType') as string
      if (t === 'entry-tag') {
        return 70
      }
      if (t === 'similar-text' || t === 'same-tag') {
        return 110
      }
      return 95
    },
    edgeElasticity: () => 80,
    gravity: 0.35,
    numIter: 1200,
  }
}