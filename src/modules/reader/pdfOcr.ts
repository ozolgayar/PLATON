import { createWorker } from 'tesseract.js'
import type { PDFDocumentProxy } from 'pdfjs-dist'

export type OcrLangCode = 'eng' | 'rus' | 'rus+eng'

export const DEFAULT_OCR_LANG: OcrLangCode = 'rus+eng'

export const OCR_RENDER_SCALE = 2.5

export async function createOcrCanvasFromPdfPage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  scale = OCR_RENDER_SCALE,
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const width = Math.floor(viewport.width)
  const height = Math.floor(viewport.height)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D недоступен')
  }
  await page.render({ canvasContext: ctx, viewport, canvas }).promise
  return canvas
}

export type OcrProgress = {
  progress: number
  status: string
}

export async function recognizeCanvasText(
  canvas: HTMLCanvasElement,
  lang: OcrLangCode,
  onProgress?: (info: OcrProgress) => void,
  signal?: { aborted: boolean },
): Promise<string> {
  const worker = await createWorker(lang, undefined, {
    logger: (message) => {
      if (signal?.aborted) {
        return
      }
      if (message.status) {
        onProgress?.({
          status: message.status,
          progress: typeof message.progress === 'number' ? message.progress : 0,
        })
      }
    },
  })

  try {
    if (signal?.aborted) {
      return ''
    }
    const result = await worker.recognize(canvas)
    if (signal?.aborted) {
      return ''
    }
    return result.data.text.replace(/\s+/g, ' ').trim()
  } finally {
    await worker.terminate()
  }
}