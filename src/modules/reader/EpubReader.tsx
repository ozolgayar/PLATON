import { useEffect, useRef, useState } from 'react'
import ePub from 'epubjs'
import type { Rendition } from 'epubjs'
import type { EntryLocator, SourceFile } from '@/services/db/types'
import { Button } from '@/shared/ui/Button'
import { SaveSelectionSheet } from './SaveSelectionSheet'
import { CreateNoteFromSelectionSheet } from './CreateNoteFromSelectionSheet'
import {
  ReaderTranslationLayer,
  readEpubHostSelection,
} from '@/modules/translation/ReaderTranslationLayer'
import '@/shared/styles/reader.css'

interface EpubReaderProps {
  sourceId: string
  sourceTitle: string
  sourceFile: SourceFile
}

export function EpubReader({ sourceId, sourceTitle, sourceFile }: EpubReaderProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const renditionRef = useRef<Rendition | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [chapter, setChapter] = useState('')
  const [cfi, setCfi] = useState<string | undefined>()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [noteSheetOpen, setNoteSheetOpen] = useState(false)
  const [draftText, setDraftText] = useState('')
  const [navToken, setNavToken] = useState(0)

  useEffect(() => {
    const url = sourceFile.objectUrl
    const host = hostRef.current
    if (!url || !host) {
      setError('Файл недоступен. Прикрепите документ заново.')
      setLoading(false)
      return
    }

    let destroyed = false
    setLoading(true)
    setError(null)

    try {
      const book = ePub(url)
      const rendition = book.renderTo(host, { width: '100%', height: '100%' })
      renditionRef.current = rendition

      void rendition.display().then(() => {
        if (!destroyed) {
          setLoading(false)
        }
      })

      rendition.on('relocated', (location) => {
        setCfi(location.start?.cfi)
      })

      void book.loaded.navigation.then((nav) => {
        const first = nav.toc?.[0]?.label
        if (first) {
          setChapter(first)
        }
      })

      return () => {
        destroyed = true
        rendition.destroy()
        book.destroy()
        renditionRef.current = null
      }
    } catch {
      setError('Не удалось открыть EPUB.')
      setLoading(false)
      return undefined
    }
  }, [sourceFile.objectUrl])

  const goPrev = () => {
    setNavToken((n) => n + 1)
    void renditionRef.current?.prev()
  }
  const goNext = () => {
    setNavToken((n) => n + 1)
    void renditionRef.current?.next()
  }

  const locatorBase: EntryLocator = {
    type: 'epub',
    sourceFileId: sourceFile.id,
    cfi,
    chapter: chapter || sourceTitle,
  }

  if (loading) {
    return <p className="reader-status">Загрузка EPUB…</p>
  }

  if (error) {
    return <p className="reader-status reader-status--error">{error}</p>
  }

  const popupEnabled = !sheetOpen && !noteSheetOpen && !loading

  return (
    <div className="reader-body">
      <div className="reader-toolbar" aria-label="Навигация EPUB">
        <Button type="button" variant="secondary" onClick={goPrev}>
          Назад
        </Button>
        <span className="reader-toolbar__meta">
          {chapter || sourceTitle}
          {cfi ? ` · ${cfi.slice(0, 24)}…` : ''}
        </span>
        <Button type="button" variant="secondary" onClick={goNext}>
          Вперёд
        </Button>
      </div>

      <div ref={hostRef} className="reader-epub-view" style={{ minHeight: '65dvh' }} />

      <ReaderTranslationLayer
        rootRef={hostRef}
        enabled={popupEnabled}
        readSelection={readEpubHostSelection}
        resetKey={navToken}
        onSaveFragment={(text) => {
          setDraftText(text)
          setSheetOpen(true)
        }}
        onCreateNote={(text) => {
          setDraftText(text)
          setNoteSheetOpen(true)
        }}
      />

      <SaveSelectionSheet
        open={sheetOpen}
        sourceId={sourceId}
        selectedText={draftText}
        position={cfi}
        locator={locatorBase}
        onClose={() => {
          setSheetOpen(false)
          setDraftText('')
        }}
        onSaved={() => {
          setDraftText('')
        }}
      />

      <CreateNoteFromSelectionSheet
        open={noteSheetOpen}
        sourceId={sourceId}
        selectedText={draftText}
        onClose={() => {
          setNoteSheetOpen(false)
          setDraftText('')
        }}
        onSaved={() => {
          setDraftText('')
        }}
      />
    </div>
  )
}