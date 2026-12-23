export function GraphLegend() {
  return (
    <div className="graph-legend" aria-label="Легенда графа">
      <p className="graph-legend__title">Легенда</p>
      <ul className="graph-legend__list">
        <li>
          <span className="graph-legend__swatch graph-legend__swatch--source" />
          Источник
        </li>
        <li>
          <span className="graph-legend__swatch graph-legend__swatch--excerpt" />
          Фрагмент
        </li>
        <li>
          <span className="graph-legend__swatch graph-legend__swatch--note" />
          Заметка
        </li>
        <li>
          <span className="graph-legend__swatch graph-legend__swatch--tag" />
          Тег
        </li>
        <li>
          <span className="graph-legend__line graph-legend__line--manual" />
          Ручная связь
        </li>
        <li>
          <span className="graph-legend__line graph-legend__line--smart" />
          Умная связь
        </li>
      </ul>
    </div>
  )
}