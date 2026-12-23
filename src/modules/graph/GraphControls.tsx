import { useState } from 'react'
import type { Tag } from '@/services/db/types'
import type { SimilarityPreset } from './graph-text-similarity'
import type { GraphFilterOptions } from './graph-types'
import { GraphLegend } from './GraphLegend'
import type { GraphLayoutMode } from './graph-layout'

export type GraphFiltersState = GraphFilterOptions

type GraphControlsProps = {
  filters: GraphFiltersState
  onChange: (next: GraphFiltersState) => void
  tags: Tag[]
  truncated: boolean
  similaritySkipped: boolean
  layoutMode: GraphLayoutMode
  onLayoutModeChange: (mode: GraphLayoutMode) => void
  onFit: () => void
  onClearSelection: () => void
  hasSelection: boolean
  collapsed?: boolean
}

function ChipToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      className={['graph-chip', checked ? 'graph-chip--on' : ''].filter(Boolean).join(' ')}
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
    >
      {label}
    </button>
  )
}

export function GraphControls({
  filters,
  onChange,
  tags,
  truncated,
  similaritySkipped,
  layoutMode,
  onLayoutModeChange,
  onFit,
  onClearSelection,
  hasSelection,
  collapsed: collapsedProp,
}: GraphControlsProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const collapsed = collapsedProp ?? false
  const patch = (partial: Partial<GraphFiltersState>) => onChange({ ...filters, ...partial })

  const body = (
    <>
      <div className="graph-controls__row">
        <input
          className="input graph-controls__search"
          type="search"
          placeholder="Источник, текст, тег, автор…"
          value={filters.searchQuery}
          onChange={(e) => patch({ searchQuery: e.target.value })}
          aria-label="Поиск в графе"
        />
        <select
          className="select graph-controls__tag"
          value={filters.tagId ?? ''}
          onChange={(e) => patch({ tagId: e.target.value || null })}
          aria-label="Фильтр по тегу"
        >
          <option value="">Все теги</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      <div className="graph-controls__section">
        <p className="graph-controls__section-title">Узлы</p>
        <div className="graph-controls__chips">
          <ChipToggle
            label="Источники"
            checked={filters.showSources}
            onChange={(v) => patch({ showSources: v })}
          />
          <ChipToggle
            label="Фрагменты"
            checked={filters.showExcerpts}
            onChange={(v) => patch({ showExcerpts: v })}
          />
          <ChipToggle
            label="Заметки"
            checked={filters.showNotes}
            onChange={(v) => patch({ showNotes: v })}
          />
          <ChipToggle
            label="Теги"
            checked={filters.showTags}
            onChange={(v) => patch({ showTags: v })}
          />
        </div>
      </div>

      <div className="graph-controls__section">
        <p className="graph-controls__section-title">Связи</p>
        <div className="graph-controls__chips">
          <ChipToggle
            label="Структурные"
            checked={filters.showStructural}
            onChange={(v) => patch({ showStructural: v })}
          />
          <ChipToggle
            label="Ручные"
            checked={filters.showManual}
            onChange={(v) => patch({ showManual: v })}
          />
          <ChipToggle
            label="Общие теги"
            checked={filters.showSameTag}
            onChange={(v) => patch({ showSameTag: v })}
          />
          <ChipToggle
            label="Похожий текст"
            checked={filters.showSimilarText}
            onChange={(v) => patch({ showSimilarText: v })}
          />
          <ChipToggle
            label="Один автор"
            checked={filters.showSameAuthor}
            onChange={(v) => patch({ showSameAuthor: v })}
          />
          <ChipToggle
            label="Один источник"
            checked={filters.showSameSource}
            onChange={(v) => patch({ showSameSource: v })}
          />
        </div>
      </div>

      {filters.showSimilarText ? (
        <div className="graph-controls__section">
          <label className="graph-controls__section-title" htmlFor="graph-similarity">
            Порог похожести
          </label>
          <select
            id="graph-similarity"
            className="select"
            value={filters.similarityPreset}
            onChange={(e) => patch({ similarityPreset: e.target.value as SimilarityPreset })}
          >
            <option value="strict">Строгий (35%)</option>
            <option value="normal">Обычный (25%)</option>
            <option value="wide">Широкий (15%)</option>
          </select>
        </div>
      ) : null}

      <div className="graph-controls__section">
        <p className="graph-controls__section-title">Расположение</p>
        <select
          className="select"
          value={layoutMode}
          onChange={(e) => onLayoutModeChange(e.target.value as GraphLayoutMode)}
          aria-label="Режим layout"
        >
          <option value="auto">Авто</option>
          <option value="circle">Круг</option>
          <option value="concentric">Слои</option>
          <option value="cose">Сеть</option>
        </select>
      </div>

      <div className="graph-controls__row graph-controls__actions">
        <button type="button" className="btn btn--secondary graph-controls__btn" onClick={onFit}>
          Уместить
        </button>
        <button
          type="button"
          className="btn btn--secondary graph-controls__btn"
          onClick={onClearSelection}
          disabled={!hasSelection}
        >
          Сбросить выделение
        </button>
      </div>

      <GraphLegend />

      {truncated ? (
        <p className="graph-controls__warn" role="status">
          Граф большой — показаны самые связанные узлы (до 200). Уточните поиск или фильтры.
        </p>
      ) : null}
      {similaritySkipped ? (
        <p className="graph-controls__warn" role="status">
          Похожий текст не считается для базы &gt;300 записей — сузьте фильтр или поиск.
        </p>
      ) : null}
    </>
  )

  if (collapsed) {
    return (
      <div className="graph-controls graph-controls--mobile">
        <button
          type="button"
          className="btn btn--secondary btn--block"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? 'Скрыть фильтры' : 'Фильтры и легенда'}
        </button>
        {mobileOpen ? body : null}
      </div>
    )
  }

  return <div className="graph-controls">{body}</div>
}