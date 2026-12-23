import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import '@fontsource-variable/manrope/wght.css'
import '@/shared/styles/global.css'
import { AuthProvider } from '@/services/auth/AuthProvider'
import { WorkspaceProvider } from '@/services/db/mock/WorkspaceContext'
import { router } from '@/app/routes'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <WorkspaceProvider>
        <Suspense
          fallback={
            <div className="page" style={{ padding: 'var(--space-4)' }}>
              Загрузка…
            </div>
          }
        >
          <RouterProvider router={router} />
        </Suspense>
      </WorkspaceProvider>
    </AuthProvider>
  </StrictMode>,
)