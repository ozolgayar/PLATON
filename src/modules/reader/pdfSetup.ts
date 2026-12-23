import { GlobalWorkerOptions } from 'pdfjs-dist'

let workerReady = false

export function ensurePdfWorker(): void {
  if (workerReady) {
    return
  }
  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()
  workerReady = true
}