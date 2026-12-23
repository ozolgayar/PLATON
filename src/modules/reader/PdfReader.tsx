import { useCallback, useEffect, useRef, useState } from 'react'
import { getDocument, TextLayer } from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { EntryLocator, SourceFile } from '@/services/db/types'
import { Button } from '@/shared/ui/Button'
import { ensurePdfWorker } from './pdfSetup'
import { SaveSelectionSheet } from './SaveSelectionSheet'
import { CreateNoteFromSelectionSheet } from './CreateNoteFromSelectionSheet'
import { ReaderTranslationLayer } from '@/modules/translation/ReaderTranslationLayer'
import { usePdfWordSelection } from './usePdfWordSelection'
import { PdfOcrPanel } from './PdfOcrPanel'
import '@/shared/styles/reader.css'

interface PdfReaderProps {
  sourceId: string
  sourceTitle: string
  sourceFile: SourceFile
}

type PageRenderState = 'idle' | 'rendering' | 'rendered'
type TextLayerState = 'unknown' | 'hasText' | 'noText'

export function PdfReader({ sourceId, sourceTitle, sourceFile }: PdfReaderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textLayerRef = useRef<HTMLDivElement>(null)
  const pdfRef = useRef<PDFDocumentProxy | null>(null)
  const renderTokenRef = useRef(0)

  const [pageNumber, setPageNumber] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [docLoading, setDocLoading] = useState(true)
  const [docError, setDocError] = useState<string | null>(null)
  const [pageRenderState, setPageRenderState] = useState<PageRenderState>('idle')
  const [textLayerState, setTextLayerState] = useState<TextLayerState>('unknown')
  const [pageError, setPageError] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [noteSheetOpen, setNoteSheetOpen] = useState(false)
  const [draftText, setDraftText] = useState('')

  const selectionEnabled =
    textLayerState === 'hasText' && !sheetOpen && !noteSheetOpen && pageRenderState === 'rendered'

  usePdfWordSelection(textLayerRef, selectionEnabled)

  useEffect(() => {
    ensurePdfWorker()
    let cancelled = false
    const url = sourceFile.objectUrl
    if (!url) {
      setDocError('Файл недоступен. Прикрепите документ заново.')
      setDocLoading(false)
      return
    }

    setDocLoading(true)
    setDocError(null)
    const task = getDocument({ url })
    task.promise
      .then((pdf) => {
        if (cancelled) {
          return
        }
        pdfRef.current = pdf
        setPageCount(pdf.numPages)
        setPageNumber(1)
        setDocLoading(false)
      })
      .catch(() => {
        if (!cancelled) {
          setDocError('Не удалось открыть PDF. Проверьте файл или попробуйте другой.')
          setDocLoading(false)
        }
      })

    return () => {
      cancelled = true
      void task.destroy()
      pdfRef.current = null
    }
  }, [sourceFile.objectUrl])

  const renderPage = useCallback(async () => {
    const pdf = pdfRef.current
    const canvas = canvasRef.current
    const textLayerEl = textLayerRef.current
    const wrap = containerRef.current
    if (!pdf || !canvas || !textLayerEl || !wrap) {
      return
    }

    const token = ++renderTokenRef.current
    setPageRenderState('rendering')
    setPageError(null)
    setTextLayerState('unknown')

    try {
      const page = await pdf.getPage(pageNumber)
      if (token !== renderTokenRef.current) {
        return
      }

      const baseViewport = page.getViewport({ scale: 1 })
      const maxWidth = Math.min(wrap.clientWidth, 720)
      const scale = Math.max(0.75, maxWidth / baseViewport.width)
      const viewport = page.getViewport({ scale })
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        return
      }

      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      canvas.style.width = `${viewport.width}px`
      canvas.style.height = `${viewport.height}px`
      textLayerEl.style.width = `${viewport.width}px`
      textLayerEl.style.height = `${viewport.height}px`
      textLayerEl.innerHTML = ''

      await page.render({ canvasContext: ctx, viewport, canvas }).promise
      if (token !== renderTokenRef.current) {
        return
      }

      const textContent = await page.getTextContent()
      const hasText = textContent.items.some((item) => 'str' in item && String(item.str).trim())
      setTextLayerState(hasText ? 'hasText' : 'noText')

      if (hasText) {
        const textLayer = new TextLayer({
          textContentSource: page.streamTextContent(),
          container: textLayerEl,
          viewport,
        })
        await textLayer.render()
      }

      if (token === renderTokenRef.current) {
        setPageRenderState('rendered')
      }
    } catch {
      if (token === renderTokenRef.current) {
        setPageError('Ошибка отображения страницы.')
        setPageRenderState('rendered')
      }
    }
  }, [pageNumber])

  useEffect(() => {
    if (!docLoading && pageCount > 0) {
      void renderPage()
    }
  }, [docLoading, pageCount, renderPage])

  const locatorBase: EntryLocator = {
    type: 'pdf',
    sourceFileId: sourceFile.id,
    page: pageNumber,
  }

  const clearSelection = () => {
    window.getSelection()?.removeAllRanges()
    setDraftText('')
  }

  if (docLoading) {
    return <p className="reader-status">Загрузка PDF…</p>
  }

  if (docError && !pageCount) {
    return <p className="reader-status reader-status--error">{docError}</p>
  }

  const pdfDoc = pdfRef.current
  const showOcr = pageRenderState === 'rendered' && textLayerState === 'noText' && pdfDoc

  return (
    <div className="reader-body">
      <div className="reader-toolbar" aria-label="Навигация PDF">
        <Button
          type="button"
          variant="secondary"
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
        >
          Назад
        </Button>
        <span className="reader-toolbar__meta">
          {sourceTitle} · стр. {pageNumber} / {pageCount || '—'}
        </span>
        <Button
          type="button"
          variant="secondary"
          disabled={pageNumber >= pageCount}
          onClick={() => setPageNumber((p) => Math.min(pageCount, p + 1))}
        >
          Вперёд
        </Button>
      </div>

      {pageRenderState === 'rendering' ? (
        <p className="reader-hint" role="status">
          Страница рендерится…
        </p>
      ) : null}

      {pageError ? <p className="reader-status reader-status--error">{pageError}</p> : null}

      {textLayerState === 'hasText' ? (
        <p className="reader-hint" style={{ margin: 0, fontSize: '0.8125rem' }}>
          Двойной щелчок по слову или Alt/Ctrl+клик — быстрый перевод слова.
        </p>
      ) : null}

      <div className="reader-page-wrap" ref={containerRef}>
        <div className="reader-pdf-page">
          <canvas ref={canvasRef} className="reader-pdf-canvas" />
          <div ref={textLayerRef} className="textLayer reader-pdf-text-layer" />
        </div>
      </div>

      {showOcr && pdfDoc ? (
        <PdfOcrPanel
          pdf={pdfDoc}
          pageNumber={pageNumber}
          sourceId={sourceId}
          sourceFileId={sourceFile.id}
        />
      ) : null}

      <ReaderTranslationLayer
        rootRef={containerRef}
        enabled={selectionEnabled}
        resetKey={pageNumber}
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
        page={String(pageNumber)}
        locator={locatorBase}
        onClose={() => {
          setSheetOpen(false)
          clearSelection()
        }}
        onSaved={() => {
          clearSelection()
        }}
      />

      <CreateNoteFromSelectionSheet
        open={noteSheetOpen}
        sourceId={sourceId}
        selectedText={draftText}
        onClose={() => {
          setNoteSheetOpen(false)
          clearSelection()
        }}
        onSaved={() => {
          clearSelection()
        }}
      />
    </div>
  )
}