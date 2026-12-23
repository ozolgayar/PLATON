import { Link } from 'react-router-dom'

interface TagChipProps {
  name: string
  to?: string
  selected?: boolean
  onClick?: () => void
}

export function TagChip({ name, to, selected = false, onClick }: TagChipProps) {
  const className = [
    'tag-chip',
    onClick ? 'tag-chip--button' : '',
    selected ? 'tag-chip--selected' : '',
  ]
    .filter(Boolean)
    .join(' ')

  if (to) {
    return (
      <Link to={to} className={className}>
        {name}
      </Link>
    )
  }

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {name}
      </button>
    )
  }

  return <span className={className}>{name}</span>
}