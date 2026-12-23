import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from './AppShell'
import { WorkspacePage } from '@/modules/workspace/WorkspacePage'
import { SourcesPage } from '@/modules/sources/SourcesPage'
import { SourceNewPage } from '@/modules/sources/SourceNewPage'
import { SourceDetailPage } from '@/modules/sources/SourceDetailPage'
import { ExcerptsPage } from '@/modules/entries/ExcerptsPage'
import { ExcerptNewPage } from '@/modules/entries/ExcerptNewPage'
import { ExcerptDetailPage } from '@/modules/entries/ExcerptDetailPage'
import { NotesPage } from '@/modules/entries/NotesPage'
import { NoteNewPage } from '@/modules/entries/NoteNewPage'
import { NoteDetailPage } from '@/modules/entries/NoteDetailPage'
import { TagsPage } from '@/modules/tags/TagsPage'
import { TagDetailPage } from '@/modules/tags/TagDetailPage'
import { SearchPage } from '@/modules/search/SearchPage'
const GraphPage = lazy(() =>
  import('@/modules/graph/GraphPage').then((m) => ({ default: m.GraphPage })),
)
import { AuthPage } from '@/modules/auth/AuthPage'
const ReaderPage = lazy(() =>
  import('@/modules/reader/ReaderPage').then((m) => ({ default: m.ReaderPage })),
)

/** Subpath hosting (GitHub Pages /PLATON/) requires basename matching Vite `base`. */
function routerBasename(): string | undefined {
  const base = import.meta.env.BASE_URL
  if (!base || base === '/') {
    return undefined
  }
  return base.replace(/\/$/, '')
}

/** Browser routes + `basename` for GitHub Pages project sites (`/PLATON/`). */
export const router = createBrowserRouter(
  [
  {
    path: '/auth',
    element: <AuthPage />,
  },
  {
    path: '/sources/:sourceId/read',
    element: <ReaderPage />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <WorkspacePage /> },
      // Trailing-slash project root (/PLATON/) can yield an empty stripped path.
      { path: '', element: <WorkspacePage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'sources/new', element: <SourceNewPage /> },
      { path: 'sources/:sourceId', element: <SourceDetailPage /> },
      { path: 'excerpts', element: <ExcerptsPage /> },
      { path: 'excerpts/new', element: <ExcerptNewPage /> },
      { path: 'excerpts/:excerptId', element: <ExcerptDetailPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'notes/new', element: <NoteNewPage /> },
      { path: 'notes/:noteId', element: <NoteDetailPage /> },
      { path: 'tags', element: <TagsPage /> },
      { path: 'tags/:tagId', element: <TagDetailPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'graph', element: <GraphPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
  ],
  { basename: routerBasename() },
)