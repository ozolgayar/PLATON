import { useCallback, useEffect, useRef, useState } from 'react'
import { translateText } from '@/services/translation/translationService'
import type { TranslateResult, TranslationDirection } from '@/services/translation/types'
import type { SelectionLengthCategory } from './selectionUtils'

const DEBOUNCE_MS = 400

type TranslationState = 'idle' | 'loading' | 'done' | 'error' | 'unconfigured'

export function useInlineTranslation(
  selectedText: string,
  lengthCategory: SelectionLengthCategory,
  direction: TranslationDirection,
  manualTrigger: number,
) {
  const [state, setState] = useState<TranslationState>('idle')
  const [result, setResult] = useState<TranslateResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const reset = useCallback(() => {
    requestIdRef.current += 1
    setState('idle')
    setResult(null)
    setError(null)
  }, [])

  const runTranslate = useCallback(
    async (text: string) => {
      const requestId = ++requestIdRef.current
      setState('loading')
      setError(null)
      setResult(null)
      try {
        const translated = await translateText({
          text,
          sourceLanguage: direction.sourceLanguage,
          targetLanguage: direction.targetLanguage,
        })
        if (requestId !== requestIdRef.current) {
          return
        }
        setResult(translated)
        setState('done')
      } catch (err) {
        if (requestId !== requestIdRef.current) {
          return
        }
        const message = err instanceof Error ? err.message : 'Ошибка перевода'
        setError(message)
        setState(message.includes('не настроен') ? 'unconfigured' : 'error')
      }
    },
    [direction.sourceLanguage, direction.targetLanguage],
  )

  useEffect(() => {
    reset()
    if (!selectedText || lengthCategory === 'empty' || lengthCategory === 'tooLong') {
      return
    }
    if (lengthCategory === 'manual') {
      if (manualTrigger === 0) {
        return
      }
      void runTranslate(selectedText)
      return
    }
    const timer = window.setTimeout(() => {
      void runTranslate(selectedText)
    }, DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [selectedText, lengthCategory, manualTrigger, direction, runTranslate, reset])

  return {
    state,
    result,
    error,
    runTranslate,
    reset,
  }
}