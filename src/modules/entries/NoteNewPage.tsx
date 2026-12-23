import { PageLayout } from '@/shared/layout/PageLayout'
import { NoteForm } from './NoteForm'

export function NoteNewPage() {
  return (
    <PageLayout
      maxWidth="narrow"
      title="Новая заметка"
      subtitle="Проверьте удобство ввода на узкой ширине — поля занимают всю доступную ширину."
    >
      <NoteForm mode="create" />
    </PageLayout>
  )
}