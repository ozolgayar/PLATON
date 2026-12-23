export interface NavItem {
  to: string
  label: string
  short: string
}

export const mainNav: NavItem[] = [
  { to: '/', label: 'Пространство', short: 'Дом' },
  { to: '/sources', label: 'Источники', short: 'Источн.' },
  { to: '/excerpts', label: 'Фрагменты', short: 'Фрагм.' },
  { to: '/notes', label: 'Заметки', short: 'Заметки' },
  { to: '/tags', label: 'Теги', short: 'Теги' },
]

export const secondaryNav: NavItem[] = [
  { to: '/search', label: 'Поиск', short: 'Поиск' },
  { to: '/graph', label: 'Граф', short: 'Граф' },
]