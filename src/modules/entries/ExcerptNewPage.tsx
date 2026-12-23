import { PageLayout } from '@/shared/layout/PageLayout'
import { ExcerptForm } from './ExcerptForm'

export function ExcerptNewPage() {
  return (
    <PageLayout
      maxWidth="narrow"
      title="Новый фрагмент"
      subtitle="Форма сохраняет данные в локальном mock-хранилище — без Supabase."
    >
      <ExcerptForm />
    </PageLayout>
  )
}