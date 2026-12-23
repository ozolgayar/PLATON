import { useEffect, useState, type FormEvent } from 'react'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { Field, Input, Textarea } from '@/shared/ui/Field'
import { TagPicker } from '@/shared/ui/TagPicker'
import { truncate } from '@/shared/lib/format'

interface CreateNoteFromSelectionSheetProps {
  open: boolean
  sourceId?: string
  selectedText: string
  onClose: () => void
  onSaved: () => void
}

function defaultTitleFromSelection(text: string): string {
  const line = text.trim().split(/\s+/).slice(0, 8).join(' ')
  return truncate(line, 72) || 'Заметка из чтения'
}

export function CreateNoteFromSelectionSheet({
  open,
  sourceId,
  selectedText,
  onClose,
  onSaved,
}: CreateNoteFromSelectionSheetProps) {
  const { workspace, createEntry, ensureTagByName } = useWorkspace()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (open) {
      const trimmed = selectedText.trim()
      setContent(trimmed)
      setTitle(defaultTitleFromSelection(trimmed))
      setSelectedTagIds([])
      setSavedNotice(false)
    }
  }, [open, selectedText])

  if (!open) {
    return null
  }

  const handleCreateTag = (name: string) => {
    void ensureTagByName(name).then((tagId) => {
      if (tagId) {
        setSelectedTagIds((prev) => (prev.includes(tagId) ? prev : [...prev, tagId]))
      }
    })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      return
    }
    await createEntry({
      type: 'note',
      sourceId: sourceId ?? null,
      title: title.trim(),
      content: content.trim(),
      tagIds: selectedTagIds,
    })
    setSavedNotice(true)
    window.setTimeout(() => {
      setSavedNotice(false)
      onSaved()
      onClose()
    }, 350)
  }

  return (
    <>
      <button type="button" className="sheet-overlay" aria-label="Закрыть" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="create-note-from-selection-title">
        <h2 id="create-note-from-selection-title" className="panel__title">
          Заметка из выделения
        </h2>
        {savedNotice ? (
          <p className="toast-inline" role="status">
            Заметка сохранена
          </p>
        ) : null}
        <form className="form-grid" onSubmit={(e) => void submit(e)}>
          <Field label="Название">
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Содержимое">
            <Textarea tall required value={content} onChange={(e) => setContent(e.target.value)} />
          </Field>
          <TagPicker
            tags={workspace.tags}
            selectedIds={selectedTagIds}
            onToggle={(tagId) => {
              setSelectedTagIds((prev) =>
                prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
              )
            }}
            onCreateByName={handleCreateTag}
          />
          <div className="form-actions">
            <Button type="submit">Сохранить заметку</Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Отмена
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}