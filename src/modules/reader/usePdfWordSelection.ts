import { useEffect, type RefObject } from 'react'

function isWordChar(char: string): boolean {
  return /[\p{L}\p{N}'’-]/u.test(char)
}

function setRangeFromPoint(x: number, y: number): boolean {
  const doc = document
  let range: Range | null = null

  if (doc.caretRangeFromPoint) {
    range = doc.caretRangeFromPoint(x, y)
  } else {
    const pos = (
      doc as Document & {
        caretPositionFromPoint?(px: number, py: number): {
          offsetNode: Node
          offset: number
        } | null
      }
    ).caretPositionFromPoint?.(x, y)
    if (pos) {
      range = doc.createRange()
      range.setStart(pos.offsetNode, pos.offset)
      range.collapse(true)
    }
  }

  if (!range) {
    return false
  }

  const node = range.startContainer
  if (node.nodeType !== Node.TEXT_NODE) {
    const parent = node.parentElement
    if (parent?.closest('.textLayer')) {
      const selection = window.getSelection()
      const r = doc.createRange()
      r.selectNodeContents(parent)
      selection?.removeAllRanges()
      selection?.addRange(r)
      return true
    }
    return false
  }

  const text = node.textContent ?? ''
  let start = range.startOffset
  let end = range.startOffset

  while (start > 0 && isWordChar(text[start - 1] ?? '')) {
    start -= 1
  }
  while (end < text.length && isWordChar(text[end] ?? '')) {
    end += 1
  }

  if (start === end) {
    return false
  }

  const wordRange = doc.createRange()
  wordRange.setStart(node, start)
  wordRange.setEnd(node, end)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(wordRange)
  return true
}

export function usePdfWordSelection(
  textLayerRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    const layer = textLayerRef.current
    if (!layer || !enabled) {
      return
    }

    const onDoubleClick = (event: MouseEvent) => {
      event.preventDefault()
      setRangeFromPoint(event.clientX, event.clientY)
    }

    const onClick = (event: MouseEvent) => {
      if (!event.altKey && !event.ctrlKey) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      setRangeFromPoint(event.clientX, event.clientY)
    }

    layer.addEventListener('dblclick', onDoubleClick)
    layer.addEventListener('click', onClick)
    return () => {
      layer.removeEventListener('dblclick', onDoubleClick)
      layer.removeEventListener('click', onClick)
    }
  }, [textLayerRef, enabled])
}