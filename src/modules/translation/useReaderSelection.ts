import { useEffect, useState, type RefObject } from 'react'
import {
  categorizeSelectionLength,
  readSelectionInContainer,
  readEpubSelectionInHost,
  readTextareaSelection,
  type SelectionLengthCategory,
} from './selectionUtils'

type SelectionReader = (root: HTMLElement | null) => { text: string; rect: DOMRect | null }

export function useReaderSelection(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  readSelection: SelectionReader = readSelectionInContainer,
) {
  const [selectedText, setSelectedText] = useState('')
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null)
  const [lengthCategory, setLengthCategory] = useState<SelectionLengthCategory>('empty')

  useEffect(() => {
    if (!enabled) {
      setSelectedText('')
      setAnchorRect(null)
      setLengthCategory('empty')
      return
    }

    const update = () => {
      const root = rootRef.current
      const { text, rect } = readSelection(root)
      setSelectedText(text)
      setAnchorRect(rect)
      setLengthCategory(categorizeSelectionLength(text))
    }

    document.addEventListener('selectionchange', update)
    document.addEventListener('mouseup', update)
    document.addEventListener('touchend', update)

    return () => {
      document.removeEventListener('selectionchange', update)
      document.removeEventListener('mouseup', update)
      document.removeEventListener('touchend', update)
    }
  }, [enabled, rootRef, readSelection])

  const clear = () => {
    setSelectedText('')
    setAnchorRect(null)
    setLengthCategory('empty')
    window.getSelection()?.removeAllRanges()
  }

  return { selectedText, anchorRect, lengthCategory, clear }
}

export const readEpubHostSelection: SelectionReader = (root) =>
  readEpubSelectionInHost(root ?? null)

export const readTextareaAsSelection =
  (textareaRef: RefObject<HTMLTextAreaElement | null>): SelectionReader =>
  () =>
    readTextareaSelection(textareaRef.current)