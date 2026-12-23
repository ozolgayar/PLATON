import { useEffect, useState } from 'react'
import { getSelectionText } from './reader-utils'

export function useTextSelection(enabled: boolean): string {
  const [selection, setSelection] = useState('')

  useEffect(() => {
    if (!enabled) {
      setSelection('')
      return
    }

    const update = () => {
      setSelection(getSelectionText())
    }

    document.addEventListener('selectionchange', update)
    document.addEventListener('mouseup', update)
    document.addEventListener('touchend', update)

    return () => {
      document.removeEventListener('selectionchange', update)
      document.removeEventListener('mouseup', update)
      document.removeEventListener('touchend', update)
    }
  }, [enabled])

  return selection
}