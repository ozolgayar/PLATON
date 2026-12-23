import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '@/services/db/mock/WorkspaceContext'
import type { SourceType } from '@/services/db/types'
import { Button } from '@/shared/ui/Button'
import { Field, Input, Select, Textarea } from '@/shared/ui/Field'
import { TagPicker } from '@/shared/ui/TagPicker'
import { activeSources } from '@/shared/lib/workspaceView'

const NEW_SOURCE = '__new__'

export function ExcerptForm() {
  const { workspace, createEntry, createSource, ensureTagByName } = useWorkspace()
  const navigate = useNavigate()
  const sources = activeSources(workspace)

  const [content, setContent] = useState('')
  const [comment, setComment] = useState('')
  const [page, setPage] = useState('')
  const [position, setPosition] = useState('')
  const [sourceChoice, setSourceChoice] = useState(sources[0]?.id ?? NEW_SOURCE)
  const [newSourceTitle, setNewSourceTitle] = useState('')
  const [newSourceAuthor, setNewSourceAuthor] = useState('')
  const [newSourceType, setNewSourceType] = useState<SourceType>('book')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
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
    if (!content.trim()) {
      return
    }

    let sourceId: string | null | undefined =
      sourceChoice === NEW_SOURCE ? null : sourceChoice

    if (sourceChoice === NEW_SOURCE && newSourceTitle.trim()) {
      sourceId = await createSource({
        title: newSourceTitle,
        author: newSourceAuthor || undefined,
        type: newSourceType,
      })
    }

    await createEntry({
      type: 'excerpt',
      content,
      comment: comment || null,
      page: page || null,
      position: position || null,
      sourceId: sourceId ?? null,
      tagIds: selectedTagIds,
    })

    setSaved(true)
    window.setTimeout(() => navigate('/excerpts'), 400)
  }

  return (
    <form className="form-grid panel" onSubmit={(e) => void onSubmit(e)}>
      {saved ? (
        <p className="toast-inline" role="status">
          Фрагмент сохранён в прототипе (mock).
        </p>
      ) : null}

      <Field label="Текст фрагмента" hint="Можно вставить длинный отрывок — карточка переносит строки.">
        <Textarea
          tall
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Вставьте цитату или отрывок…"
        />
      </Field>

      <Field label="Источник">
        <Select
          value={sourceChoice}
          onChange={(e) => setSourceChoice(e.target.value)}
        >
          {sources.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
              {s.author ? ` — ${s.author}` : ''}
            </option>
          ))}
          <option value={NEW_SOURCE}>+ Новый источник</option>
        </Select>
      </Field>

      {sourceChoice === NEW_SOURCE ? (
        <>
          <Field label="Название источника">
            <Input
              value={newSourceTitle}
              onChange={(e) => setNewSourceTitle(e.target.value)}
              placeholder="Книга или статья"
            />
          </Field>
          <Field label="Автор">
            <Input
              value={newSourceAuthor}
              onChange={(e) => setNewSourceAuthor(e.target.value)}
            />
          </Field>
          <Field label="Тип">
            <Select
              value={newSourceType}
              onChange={(e) => setNewSourceType(e.target.value as SourceType)}
            >
              <option value="book">Книга</option>
              <option value="article">Статья</option>
              <option value="publication">Публикация</option>
              <option value="other">Другое</option>
            </Select>
          </Field>
        </>
      ) : null}

      <div className="filter-bar">
        <Field label="Страница">
          <Input value={page} onChange={(e) => setPage(e.target.value)} inputMode="numeric" />
        </Field>
        <Field label="Позиция">
          <Input value={position} onChange={(e) => setPosition(e.target.value)} />
        </Field>
      </div>

      <Field label="Комментарий">
        <Textarea value={comment} onChange={(e) => setComment(e.target.value)} />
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
        <Button type="submit">Сохранить фрагмент</Button>
        <Button type="button" variant="secondary" onClick={() => navigate('/excerpts')}>
          Отмена
        </Button>
      </div>
    </form>
  )
}