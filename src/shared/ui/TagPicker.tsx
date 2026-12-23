import { useState } from 'react'
import { Field, Input } from './Field'
import { TagChip } from './TagChip'
import type { Tag } from '@/services/db/types'

interface TagPickerProps {
  tags: Tag[]
  selectedIds: string[]
  onToggle: (tagId: string) => void
  onCreateByName: (name: string) => void
}

export function TagPicker({ tags, selectedIds, onToggle, onCreateByName }: TagPickerProps) {
  const [newTagName, setNewTagName] = useState('')

  const handleAdd = () => {
    const name = newTagName.trim()
    if (!name) {
      return
    }
    onCreateByName(name)
    setNewTagName('')
  }

  return (
    <Field label="Теги" hint="Нажмите тег, чтобы назначить или снять. Можно создать новый по имени.">
      <div className="chip-row" style={{ marginBottom: 'var(--space-3)' }}>
        {tags.map((tag) => (
          <TagChip
            key={tag.id}
            name={tag.name}
            selected={selectedIds.includes(tag.id)}
            onClick={() => onToggle(tag.id)}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <Input
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          placeholder="Новый тег"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAdd()
            }
          }}
          style={{ flex: '1 1 160px' }}
        />
        <button type="button" className="btn btn--secondary" onClick={handleAdd}>
          Добавить тег
        </button>
      </div>
    </Field>
  )
}