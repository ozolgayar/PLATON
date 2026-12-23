import { PageLayout } from '@/shared/layout/PageLayout'
import { SourceForm } from './SourceForm'

export function SourceNewPage() {
  return (
    <PageLayout
      maxWidth="narrow"
      title="Новый источник"
      subtitle="Выберите свой PDF или EPUB, заполните сведения об источнике и откройте чтение. Выделенный текст сохраняется как фрагмент с комментарием и тегами."
    >
      <SourceForm />
    </PageLayout>
  )
}