export const AUTO_TRANSLATE_MAX = 800
export const MANUAL_TRANSLATE_MAX = 3000

export type SelectionLengthCategory = 'empty' | 'auto' | 'manual' | 'tooLong'

export function categorizeSelectionLength(text: string): SelectionLengthCategory {
  const len = text.trim().length
  if (len === 0) {
    return 'empty'
  }
  if (len <= AUTO_TRANSLATE_MAX) {
    return 'auto'
  }
  if (len <= MANUAL_TRANSLATE_MAX) {
    return 'manual'
  }
  return 'tooLong'
}

export function normalizeSelectionText(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function readSelectionInContainer(
  container: HTMLElement | null,
): { text: string; rect: DOMRect | null } {
  if (!container) {
    return { text: '', rect: null }
  }
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return { text: '', rect: null }
  }
  const anchor = selection.anchorNode
  if (!anchor || !container.contains(anchor)) {
    return { text: '', rect: null }
  }
  const text = normalizeSelectionText(selection.toString())
  if (!text) {
    return { text: '', rect: null }
  }
  const range = selection.getRangeAt(0)
  const rect = range.getBoundingClientRect()
  return { text, rect }
}

export function readEpubSelectionInHost(
  host: HTMLElement | null,
): { text: string; rect: DOMRect | null } {
  if (!host) {
    return { text: '', rect: null }
  }
  const iframe = host.querySelector('iframe')
  const doc = iframe?.contentDocument
  const selection = doc?.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return { text: '', rect: null }
  }
  const text = normalizeSelectionText(selection.toString())
  if (!text) {
    return { text: '', rect: null }
  }
  const range = selection.getRangeAt(0)
  const inner = range.getBoundingClientRect()
  const iframeRect = iframe?.getBoundingClientRect()
  const rect = iframeRect
    ? new DOMRect(
        iframeRect.left + inner.left,
        iframeRect.top + inner.top,
        inner.width,
        inner.height,
      )
    : host.getBoundingClientRect()
  return { text, rect }
}

export function readTextareaSelection(
  textarea: HTMLTextAreaElement | null,
): { text: string; rect: DOMRect | null } {
  if (!textarea) {
    return { text: '', rect: null }
  }
  const { selectionStart, selectionEnd } = textarea
  if (selectionStart === selectionEnd) {
    return { text: '', rect: null }
  }
  const text = normalizeSelectionText(textarea.value.slice(selectionStart, selectionEnd))
  if (!text) {
    return { text: '', rect: null }
  }
  return { text, rect: textarea.getBoundingClientRect() }
}