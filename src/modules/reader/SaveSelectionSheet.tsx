import { useEffect, useState, type FormEvent } from 'react'
import type { EntryLocator } from '@/services/db/types'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { Field, Textarea } from '@/shared/ui/Field'
import { TagPicker } from '@/shared/ui/TagPicker'

interface SaveSelectionSheetProps {
  open: boolean
  sourceId: string
  selectedText: string
  editable?: boolean
  contentLabel?: string
  page?: string
  position?: string
  locator: EntryLocator
  onClose: () => void
  onSaved: () => void
}

export function SaveSelectionSheet({
  open,
  sourceId,
  selectedText,
  editable = false,
  contentLabel = 'Выделенный текст',
  page,
  position,
  locator,
  onClose,
  onSaved,
}: SaveSelectionSheetProps) {
  const { workspace, createExcerptFromSelection, ensureTagByName } = useWorkspace()
  const [content, setContent] = useState(selectedText)
  const [comment, setComment] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (open) {
      setContent(selectedText)
      setComment('')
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
    const trimmed = content.trim()
    if (!trimmed) {
      return
    }
    await createExcerptFromSelection({
      sourceId,
      content: trimmed,
      comment: comment.trim() || null,
      page: page ?? null,
      position: position ?? null,
      locator: {
        ...locator,
        selectedText: trimmed,
      },
      tagIds: selectedTagIds,
    })
    setSavedNotice(true)
    window.setTimeout(() => {
      setComment('')
      setSelectedTagIds([])
      setSavedNotice(false)
      onSaved()
      onClose()
    }, 350)
  }

  return (
    <>
      <button type="button" className="sheet-overlay" aria-label="Закрыть" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="save-selection-title">
        <h2 id="save-selection-title" className="panel__title">
          Сохранить фрагмент
        </h2>
        {savedNotice ? (
          <p className="toast-inline" role="status">
            Фрагмент сохранён
          </p>
        ) : null}
        <form className="form-grid" onSubmit={(e) => void submit(e)}>
          <Field label={contentLabel}>
            <Textarea
              tall
              value={content}
              readOnly={!editable}
              onChange={(e) => setContent(e.target.value)}
            />
          </Field>
          <Field label="Комментарий">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Необязательно"
            />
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
            <Button type="submit">Сохранить</Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Отмена
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}