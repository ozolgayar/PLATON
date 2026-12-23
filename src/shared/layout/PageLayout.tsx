import type { ReactNode } from 'react'
import { PageHeader } from '@/shared/ui/PageHeader'

export type PageMaxWidth = 'default' | 'narrow' | 'wide' | 'full'

const containerClass: Record<PageMaxWidth, string> = {
  default: 'app-container',
  narrow: 'app-container app-container--narrow',
  wide: 'app-container app-container--wide',
  full: 'app-container app-container--full',
}

export interface PageLayoutProps {
  title?: string
  subtitle?: string
  actions?: ReactNode
  maxWidth?: PageMaxWidth
  children: ReactNode
  className?: string
}

export function PageLayout({
  title,
  subtitle,
  actions,
  maxWidth = 'default',
  children,
  className = '',
}: PageLayoutProps) {
  const rootClass = [containerClass[maxWidth], 'page-layout', className].filter(Boolean).join(' ')

  return (
    <div className={rootClass}>
      {title ? (
        <PageHeader title={title} subtitle={subtitle} actions={actions} />
      ) : null}
      <div className="page-layout__body">{children}</div>
    </div>
  )
}