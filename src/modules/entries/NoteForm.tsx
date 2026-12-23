import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import { Button } from '@/shared/ui/Button'
import { Field, Input, Textarea } from '@/shared/ui/Field'
import { TagPicker } from '@/shared/ui/TagPicker'
interface NoteFormProps {
  mode: 'create' | 'edit'
  entryId?: string
  initialTitle?: string
  initialContent?: string
  initialTagIds?: string[]
}

export function NoteForm({
  mode,
  entryId,
  initialTitle = '',
  initialContent = '',
  initialTagIds = [],
}: NoteFormProps) {
  const { workspace, createEntry, patchEntry, ensureTagByName } = useWorkspace()
  const navigate = useNavigate()

  const [title, setTitle] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds)
  const [saved, setSaved] = useState(false)

  const handleCreateTag = (name: string) => {
    void ensureTagByName(name).then((tagId) => {
      if (tagId) {
        setSelectedTagIds((prev) => (prev.includes(tagId) ? prev : [...prev, tagId]))
      }
    })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      return
    }

    if (mode === 'create') {
      const id = await createEntry({
        type: 'note',
        title: title.trim(),
        content,
        tagIds: selectedTagIds,
      })
      setSaved(true)
      if (id) {
        window.setTimeout(() => navigate(`/notes/${id}`), 300)
      }
      return
    }

    if (entryId) {
      await patchEntry(entryId, {
        title: title.trim(),
        content,
        tagIds: selectedTagIds,
      })
      setSaved(true)
    }
  }

  return (
    <form className="form-grid panel" onSubmit={(e) => void onSubmit(e)}>
      {saved ? (
        <p className="toast-inline" role="status">
          Заметка сохранена в прототипе (mock).
        </p>
      ) : null}

      <Field label="Название">
        <Input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Краткий заголовок мысли"
        />
      </Field>

      <Field
        label="Содержимое"
        hint="Подсказка: в будущем здесь будет автодополнение [[ссылок]]. Сейчас можно писать текст свободно."
      >
        <Textarea
          tall
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Ваша мысль…"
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
        <Button type="submit">{mode === 'create' ? 'Создать заметку' : 'Сохранить'}</Button>
        <Button type="button" variant="secondary" onClick={() => navigate('/notes')}>
          К списку
        </Button>
      </div>
    </form>
  )
}