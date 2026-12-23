import { useEffect, useRef, useState, type RefObject } from 'react'
import { InlineTranslationPopup } from './InlineTranslationPopup'
import { useReaderSelection } from './useReaderSelection'
import { readEpubSelectionInHost, type SelectionLengthCategory } from './selectionUtils'

type SelectionReader = (root: HTMLElement | null) => { text: string; rect: DOMRect | null }

interface ActiveSelection {
  text: string
  rect: DOMRect | null
  lengthCategory: SelectionLengthCategory
}

interface ReaderTranslationLayerProps {
  rootRef: RefObject<HTMLElement | null>
  enabled: boolean
  readSelection?: SelectionReader
  onSaveFragment: (text: string) => void
  onCreateNote: (text: string) => void
  resetKey?: string | number
}

export function ReaderTranslationLayer({
  rootRef,
  enabled,
  readSelection,
  onSaveFragment,
  onCreateNote,
  resetKey,
}: ReaderTranslationLayerProps) {
  const popupRef = useRef<HTMLDivElement>(null)
  const { selectedText, anchorRect, lengthCategory, clear } = useReaderSelection(
    rootRef,
    enabled,
    readSelection,
  )
  const [active, setActive] = useState<ActiveSelection | null>(null)

  useEffect(() => {
    setActive(null)
    clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when page/nav changes
  }, [resetKey])

  useEffect(() => {
    if (!enabled) {
      setActive(null)
      return
    }
    if (selectedText && lengthCategory !== 'empty') {
      setActive({
        text: selectedText,
        rect: anchorRect,
        lengthCategory,
      })
    }
  }, [selectedText, anchorRect, lengthCategory, enabled])

  useEffect(() => {
    if (!active || !enabled) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }
      if (popupRef.current?.contains(target)) {
        return
      }
      const root = rootRef.current
      if (root?.contains(target)) {
        return
      }
      setActive(null)
      clear()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [active, enabled, rootRef, clear])

  if (!enabled || !active) {
    return null
  }

  return (
    <div ref={popupRef}>
      <InlineTranslationPopup
        selectedText={active.text}
        anchorRect={active.rect}
        lengthCategory={active.lengthCategory}
        onClose={() => {
          setActive(null)
          clear()
        }}
        onSaveFragment={(text) => {
          onSaveFragment(text)
          setActive(null)
          clear()
        }}
        onCreateNote={(text) => {
          onCreateNote(text)
          setActive(null)
          clear()
        }}
      />
    </div>
  )
}

export function readEpubHostSelection(root: HTMLElement | null) {
  return readEpubSelectionInHost(root)
}