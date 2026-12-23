import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Field'
import {
  DIRECTION_PRESETS,
  directionToPreset,
  loadTranslationDirection,
  presetToDirection,
  saveTranslationDirection,
  type TranslationDirectionPreset,
} from './translationPrefs'
import { useInlineTranslation } from './useInlineTranslation'
import { MANUAL_TRANSLATE_MAX, type SelectionLengthCategory } from './selectionUtils'
import '@/shared/styles/inline-translation.css'

interface InlineTranslationPopupProps {
  selectedText: string
  anchorRect: DOMRect | null
  lengthCategory: SelectionLengthCategory
  onClose: () => void
  onSaveFragment: (text: string) => void
  onCreateNote: (text: string) => void
}

function useIsMobileSheet(): boolean {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const handler = () => setMobile(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return mobile
}

function popoverPosition(rect: DOMRect | null, isMobile: boolean): CSSProperties {
  if (isMobile) {
    return {}
  }
  if (!rect) {
    return { top: '30%', left: '50%', transform: 'translateX(-50%)', width: 340 }
  }
  const margin = 8
  const width = Math.min(340, window.innerWidth - margin * 2)
  let left = rect.left + rect.width / 2 - width / 2
  left = Math.max(margin, Math.min(left, window.innerWidth - width - margin))
  let top = rect.bottom + margin
  if (top + 180 > window.innerHeight) {
    top = Math.max(margin, rect.top - 180 - margin)
  }
  return { top, left, width }
}

export function InlineTranslationPopup({
  selectedText,
  anchorRect,
  lengthCategory,
  onClose,
  onSaveFragment,
  onCreateNote,
}: InlineTranslationPopupProps) {
  const isMobile = useIsMobileSheet()
  const [preset, setPreset] = useState<TranslationDirectionPreset>(() =>
    directionToPreset(loadTranslationDirection()),
  )
  const [manualTrigger, setManualTrigger] = useState(0)

  const direction = useMemo(() => presetToDirection(preset), [preset])

  const { state, result, error } = useInlineTranslation(
    selectedText,
    lengthCategory,
    direction,
    manualTrigger,
  )

  useEffect(() => {
    setManualTrigger(0)
  }, [selectedText])

  const preview =
    selectedText.length > 100 ? `${selectedText.slice(0, 100)}…` : selectedText

  const style = popoverPosition(anchorRect, isMobile)
  const className = isMobile
    ? 'inline-translation inline-translation--sheet'
    : 'inline-translation inline-translation--float'

  return (
    <div
      className={className}
      style={style}
      role="dialog"
      aria-label="Быстрый перевод"
      onMouseDown={(e) => e.preventDefault()}
    >
      <p className="inline-translation__preview">{preview}</p>

      <Select
        className="inline-translation__direction"
        value={preset}
        onChange={(e) => {
          const next = e.target.value as TranslationDirectionPreset
          setPreset(next)
          saveTranslationDirection(next)
          setManualTrigger(0)
        }}
        aria-label="Направление перевода"
      >
        {DIRECTION_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </Select>

      {lengthCategory === 'tooLong' ? (
        <p className="inline-translation__hint">
          Слишком длинный фрагмент для быстрого перевода (больше {MANUAL_TRANSLATE_MAX} символов).
        </p>
      ) : null}

      {lengthCategory === 'manual' && manualTrigger === 0 ? (
        <Button type="button" variant="secondary" onClick={() => setManualTrigger((n) => n + 1)}>
          Перевести
        </Button>
      ) : null}

      {state === 'loading' ? <p className="inline-translation__hint">Переводим…</p> : null}

      {state === 'unconfigured' ? (
        <p className="inline-translation__hint">Переводчик не настроен.</p>
      ) : null}

      {state === 'error' && error ? (
        <p className="reader-status reader-status--error" style={{ textAlign: 'left', margin: 0 }}>
          {error}
        </p>
      ) : null}

      {result?.translatedText ? (
        <p className="inline-translation__translation">{result.translatedText}</p>
      ) : null}

      <div className="inline-translation__actions">
        <Button type="button" onClick={() => onSaveFragment(selectedText)}>
          Фрагмент
        </Button>
        <Button type="button" variant="secondary" onClick={() => onCreateNote(selectedText)}>
          Заметка
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={!result?.translatedText}
          onClick={() => {
            if (!result?.translatedText) {
              return
            }
            void navigator.clipboard.writeText(result.translatedText).catch(() => {
              window.alert('Не удалось скопировать в буфер обмена.')
            })
          }}
        >
          Скопировать
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Закрыть
        </Button>
      </div>
    </div>
  )
}