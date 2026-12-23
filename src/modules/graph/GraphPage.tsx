import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageLayout } from '@/shared/layout/PageLayout'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { useIsMobile } from '@/shared/lib/useIsMobile'
import { buildKnowledgeGraph } from './graph-adapter'
import { DEFAULT_GRAPH_FILTER_OPTIONS, type GraphNode } from './graph-types'
import { GraphControls, type GraphFiltersState } from './GraphControls'
import { GraphDetailsPanel } from './GraphDetailsPanel'
import { GraphMobileList } from './GraphMobileList'
import { KnowledgeGraph, type KnowledgeGraphHandle } from './KnowledgeGraph'
import type { GraphLayoutMode } from './graph-layout'
import { routeForGraphEntity } from './graph-routes'
import './graph.css'

const DEFAULT_FILTERS: GraphFiltersState = {
  ...DEFAULT_GRAPH_FILTER_OPTIONS,
  searchQuery: '',
  tagId: null,
}

type MobileTab = 'graph' | 'links'

export function GraphPage() {
  const { workspace, workspaceLoading, workspaceError } = useWorkspace()
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const graphRef = useRef<KnowledgeGraphHandle>(null)

  const [filters, setFilters] = useState<GraphFiltersState>(DEFAULT_FILTERS)
  const debouncedSearch = useDebouncedValue(filters.searchQuery, 280)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>('links')
  const [layoutMode, setLayoutMode] = useState<GraphLayoutMode>('auto')

  const graphInput = useMemo(
    () => ({
      sources: workspace.sources,
      entries: workspace.entries,
      tags: workspace.tags,
      links: workspace.links,
    }),
    [workspace],
  )

  const graphResult = useMemo(
    () =>
      buildKnowledgeGraph(graphInput, {
        ...filters,
        searchQuery: debouncedSearch,
      }),
    [graphInput, filters, debouncedSearch],
  )

  const nodeById = useMemo(
    () => new Map(graphResult.nodes.map((n) => [n.id, n])),
    [graphResult.nodes],
  )

  const selectedNode = useMemo(
    () => graphResult.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graphResult.nodes, selectedNodeId],
  )

  const selectedSource = useMemo(() => {
    if (!selectedNode || selectedNode.type !== 'source') {
      return undefined
    }
    return workspace.sources.find((s) => s.id === selectedNode.entityId)
  }, [selectedNode, workspace.sources])

  const selectedEntry = useMemo(() => {
    if (!selectedNode || (selectedNode.type !== 'excerpt' && selectedNode.type !== 'note')) {
      return undefined
    }
    return workspace.entries.find((e) => e.id === selectedNode.entityId)
  }, [selectedNode, workspace.entries])

  const entrySource = useMemo(() => {
    if (!selectedEntry?.sourceId) {
      return undefined
    }
    return workspace.sources.find((s) => s.id === selectedEntry.sourceId)
  }, [selectedEntry, workspace.sources])

  const selectedTag = useMemo(() => {
    if (!selectedNode || selectedNode.type !== 'tag') {
      return undefined
    }
    return workspace.tags.find((t) => t.id === selectedNode.entityId)
  }, [selectedNode, workspace.tags])

  const emptyMessage =
    graphResult.stats.emptyReason === 'no-data'
      ? 'Добавьте источники, фрагменты или заметки — здесь появятся связи.'
      : 'По текущим фильтрам связей нет.'

  const onSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId)
  }, [])

  const openNodeById = useCallback(
    (nodeId: string) => {
      const node = graphResult.nodes.find((n) => n.id === nodeId)
      if (!node) {
        return
      }
      const route = routeForGraphEntity(node.entityType, node.entityId)
      if (route) {
        navigate(route)
      }
    },
    [graphResult.nodes, navigate],
  )

  const onNodeOpenNavigate = useCallback(
    (node: GraphNode) => {
      openNodeById(node.id)
    },
    [openNodeById],
  )

  const showGraphCanvas = !isMobile || mobileTab === 'graph'
  const showList = isMobile && mobileTab === 'links'

  return (
    <PageLayout
      maxWidth="wide"
      title="Граф связей"
      subtitle="Структурные, ручные и умные связи (без AI). Наведите на линию — причина; клик — выделение."
    >
      {workspaceLoading ? <p className="graph-loading">Загрузка данных…</p> : null}
      {workspaceError ? (
        <p className="reader-status reader-status--error" role="alert">
          {workspaceError}
        </p>
      ) : null}

      {isMobile ? (
        <div className="graph-mobile-tabs" role="tablist" aria-label="Режим графа">
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'graph'}
            className={[
              'graph-mobile-tabs__btn',
              mobileTab === 'graph' ? 'graph-mobile-tabs__btn--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setMobileTab('graph')}
          >
            Граф
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'links'}
            className={[
              'graph-mobile-tabs__btn',
              mobileTab === 'links' ? 'graph-mobile-tabs__btn--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setMobileTab('links')}
          >
            Связи
          </button>
        </div>
      ) : null}

      {showList ? (
        <>
          <GraphControls
            collapsed
            filters={filters}
            onChange={setFilters}
            tags={workspace.tags}
            truncated={graphResult.stats.truncated}
            similaritySkipped={graphResult.stats.similaritySkipped}
            layoutMode={layoutMode}
            onLayoutModeChange={setLayoutMode}
            onFit={() => graphRef.current?.fit()}
            onClearSelection={() => setSelectedNodeId(null)}
            hasSelection={Boolean(selectedNodeId)}
          />
          <GraphMobileList
            edges={graphResult.edges}
            nodes={graphResult.nodes}
            emptyMessage={emptyMessage}
          />
        </>
      ) : (
        <div className="graph-layout">
          <div className="graph-layout__side graph-layout__side--controls">
            <GraphControls
              filters={filters}
              onChange={setFilters}
              tags={workspace.tags}
              truncated={graphResult.stats.truncated}
              similaritySkipped={graphResult.stats.similaritySkipped}
              layoutMode={layoutMode}
              onLayoutModeChange={setLayoutMode}
              onFit={() => graphRef.current?.fit()}
              onClearSelection={() => setSelectedNodeId(null)}
              hasSelection={Boolean(selectedNodeId)}
            />
          </div>

          <div className="graph-layout__center">
            {graphResult.stats.emptyReason ? (
              <p className="graph-empty">{emptyMessage}</p>
            ) : showGraphCanvas ? (
              <KnowledgeGraph
                ref={graphRef}
                nodes={graphResult.nodes}
                edges={graphResult.edges}
                selectedNodeId={selectedNodeId}
                searchMatchIds={graphResult.searchMatchIds}
                layoutMode={layoutMode}
                onSelectNode={onSelectNode}
                onOpenNode={openNodeById}
              />
            ) : null}
          </div>

          <div className="graph-layout__side graph-layout__side--details">
            <GraphDetailsPanel
              stats={graphResult.stats}
              node={selectedNode}
              edges={graphResult.edges}
              nodeById={nodeById}
              source={selectedSource}
              entry={selectedEntry}
              tag={selectedTag}
              entrySource={entrySource}
              onClose={() => setSelectedNodeId(null)}
              onSelectNode={onSelectNode}
            />
            {selectedNode && isMobile ? (
              <button
                type="button"
                className="btn btn--primary btn--block"
                style={{ marginTop: 'var(--space-3)' }}
                onClick={() => onNodeOpenNavigate(selectedNode)}
              >
                Открыть запись
              </button>
            ) : null}
          </div>
        </div>
      )}
    </PageLayout>
  )
}