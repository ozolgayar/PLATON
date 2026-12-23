import { useCallback, useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { EntryLocator } from '@/services/db/types'
import { Button } from '@/shared/ui/Button'
import { Field, Select, Textarea } from '@/shared/ui/Field'
import {
  DEFAULT_OCR_LANG,
  recognizeCanvasText,
  createOcrCanvasFromPdfPage,
  type OcrLangCode,
} from './pdfOcr'
import { SaveSelectionSheet } from './SaveSelectionSheet'
import { CreateNoteFromSelectionSheet } from './CreateNoteFromSelectionSheet'
import { ReaderTranslationLayer } from '@/modules/translation/ReaderTranslationLayer'
import { readTextareaAsSelection } from '@/modules/translation/useReaderSelection'

type OcrUiState = 'idle' | 'running' | 'done' | 'error'

interface PdfOcrPanelProps {
  pdf: PDFDocumentProxy
  pageNumber: number
  sourceId: string
  sourceFileId: string
}

export function PdfOcrPanel({ pdf, pageNumber, sourceId, sourceFileId }: PdfOcrPanelProps) {
  const [lang, setLang] = useState<OcrLangCode>(DEFAULT_OCR_LANG)
  const [ocrState, setOcrState] = useState<OcrUiState>('idle')
  const [progress, setProgress] = useState(0)
  const [progressStatus, setProgressStatus] = useState('')
  const [ocrText, setOcrText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetManual, setSheetManual] = useState(false)
  const [sheetDraft, setSheetDraft] = useState('')
  const [noteSheetOpen, setNoteSheetOpen] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')

  const ocrPanelRef = useRef<HTMLElement>(null)
  const ocrTextareaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef({ aborted: false, page: pageNumber })

  useEffect(() => {
    abortRef.current.aborted = true
    abortRef.current = { aborted: false, page: pageNumber }
    setOcrState('idle')
    setOcrText('')
    setErrorMessage(null)
    setProgress(0)
    setProgressStatus('')
    setSheetOpen(false)
    setNoteSheetOpen(false)
  }, [pageNumber])

  const locatorForSheet = (): EntryLocator => ({
    type: 'pdf',
    sourceFileId,
    page: pageNumber,
    ...(sheetManual ? { manual: true as const } : { ocr: true as const }),
  })

  const runOcr = useCallback(async () => {
    const session = { aborted: false, page: pageNumber }
    abortRef.current = session
    setOcrState('running')
    setErrorMessage(null)
    setProgress(0)
    setProgressStatus('Подготовка…')
    setOcrText('')

    try {
      const canvas = await createOcrCanvasFromPdfPage(pdf, pageNumber)
      if (session.aborted || session.page !== pageNumber) {
        return
      }
      const text = await recognizeCanvasText(
        canvas,
        lang,
        (info) => {
          if (session.aborted) {
            return
          }
          setProgressStatus(info.status)
          setProgress(Math.round(info.progress * 100))
        },
        session,
      )
      if (session.aborted || session.page !== pageNumber) {
        return
      }
      setOcrText(text)
      if (text) {
        setOcrState('done')
      } else {
        setOcrState('error')
        setErrorMessage('Не удалось уверенно распознать текст на этой странице.')
      }
    } catch {
      if (!session.aborted && session.page === pageNumber) {
        setOcrState('error')
        setErrorMessage(
          'Ошибка OCR. Нужен интернет для первой загрузки языковых данных Tesseract. Попробуйте снова.',
        )
      }
    }
  }, [pdf, pageNumber, lang])

  const openSaveSheet = (manual: boolean, draft: string) => {
    setSheetManual(manual)
    setSheetDraft(draft)
    setSheetOpen(true)
  }

  const copyText = async () => {
    if (!ocrText) {
      return
    }
    try {
      await navigator.clipboard.writeText(ocrText)
    } catch {
      // ignore
    }
  }

  return (
    <section ref={ocrPanelRef} className="reader-ocr panel stack">
      <p className="card__body" style={{ margin: 0 }}>
        Эта страница похожа на скан. Выделение текста недоступно, но можно распознать страницу.
      </p>

      <Field label="Язык OCR">
        <Select
          value={lang}
          disabled={ocrState === 'running'}
          onChange={(e) => setLang(e.target.value as OcrLangCode)}
        >
          <option value="eng">English</option>
          <option value="rus">Русский</option>
          <option value="rus+eng">Русский + English</option>
        </Select>
      </Field>

      <div className="form-actions" style={{ paddingTop: 0 }}>
        <Button type="button" disabled={ocrState === 'running'} onClick={() => void runOcr()}>
          {ocrState === 'running' ? 'Распознаём…' : 'Распознать страницу'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => openSaveSheet(true, ocrText)}>
          Добавить фрагмент вручную
        </Button>
      </div>

      {ocrState === 'running' ? (
        <div className="reader-ocr-progress" role="status" aria-live="polite">
          <p className="reader-hint" style={{ margin: 0 }}>
            Распознаём страницу… {progress > 0 ? `${progress}%` : ''}
            {progressStatus ? ` (${progressStatus})` : ''}
          </p>
          <div className="reader-ocr-progress__bar" aria-hidden>
            <div
              className="reader-ocr-progress__fill"
              style={{ width: `${Math.min(100, Math.max(progress, 4))}%` }}
            />
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <p className="reader-status reader-status--error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {ocrText ? (
        <Field label="Результат OCR" hint="Поправьте ошибки распознавания перед сохранением.">
          <Textarea
            tall
            ref={ocrTextareaRef}
            value={ocrText}
            onChange={(e) => setOcrText(e.target.value)}
          />
          <div className="form-actions">
            <Button type="button" onClick={() => openSaveSheet(false, ocrText)} disabled={!ocrText.trim()}>
              Сохранить как фрагмент
            </Button>
            <Button type="button" variant="secondary" onClick={() => void copyText()} disabled={!ocrText.trim()}>
              Скопировать
            </Button>
            <Button type="button" variant="ghost" onClick={() => openSaveSheet(false, ocrText)}>
              Теги и комментарий…
            </Button>
          </div>
        </Field>
      ) : null}

      <ReaderTranslationLayer
        rootRef={ocrPanelRef}
        enabled={Boolean(ocrText) && !sheetOpen && !noteSheetOpen}
        resetKey={`${pageNumber}-${ocrState}`}
        readSelection={readTextareaAsSelection(ocrTextareaRef)}
        onSaveFragment={(text) => {
          setSheetManual(false)
          setSheetDraft(text)
          setSheetOpen(true)
        }}
        onCreateNote={(text) => {
          setNoteDraft(text)
          setNoteSheetOpen(true)
        }}
      />

      <SaveSelectionSheet
        open={sheetOpen}
        sourceId={sourceId}
        selectedText={sheetDraft}
        editable
        contentLabel={sheetManual ? 'Текст фрагмента' : 'Распознанный текст'}
        page={String(pageNumber)}
        locator={locatorForSheet()}
        onClose={() => setSheetOpen(false)}
        onSaved={() => setSheetOpen(false)}
      />

      <CreateNoteFromSelectionSheet
        open={noteSheetOpen}
        sourceId={sourceId}
        selectedText={noteDraft}
        onClose={() => setNoteSheetOpen(false)}
        onSaved={() => setNoteSheetOpen(false)}
      />
    </section>
  )
}