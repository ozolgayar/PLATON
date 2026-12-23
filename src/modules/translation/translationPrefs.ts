import type { TranslationDirection } from '@/services/translation/types'

const STORAGE_KEY = 'platon-translation-direction'

export const DEFAULT_TRANSLATION_DIRECTION: TranslationDirection = {
  sourceLanguage: 'auto',
  targetLanguage: 'ru',
}

export type TranslationDirectionPreset =
  | 'auto-ru'
  | 'auto-en'
  | 'en-ru'
  | 'ru-en'

export const DIRECTION_PRESETS: { id: TranslationDirectionPreset; label: string }[] = [
  { id: 'auto-ru', label: 'Auto → RU' },
  { id: 'auto-en', label: 'Auto → EN' },
  { id: 'en-ru', label: 'EN → RU' },
  { id: 'ru-en', label: 'RU → EN' },
]

export function presetToDirection(preset: TranslationDirectionPreset): TranslationDirection {
  switch (preset) {
    case 'auto-ru':
      return { sourceLanguage: 'auto', targetLanguage: 'ru' }
    case 'auto-en':
      return { sourceLanguage: 'auto', targetLanguage: 'en' }
    case 'en-ru':
      return { sourceLanguage: 'en', targetLanguage: 'ru' }
    case 'ru-en':
      return { sourceLanguage: 'ru', targetLanguage: 'en' }
    default: {
      const exhaustive: never = preset
      return exhaustive
    }
  }
}

export function directionToPreset(direction: TranslationDirection): TranslationDirectionPreset {
  if (direction.sourceLanguage === 'auto' && direction.targetLanguage === 'ru') {
    return 'auto-ru'
  }
  if (direction.sourceLanguage === 'auto' && direction.targetLanguage === 'en') {
    return 'auto-en'
  }
  if (direction.sourceLanguage === 'en' && direction.targetLanguage === 'ru') {
    return 'en-ru'
  }
  return 'ru-en'
}

export function loadTranslationDirection(): TranslationDirection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return DEFAULT_TRANSLATION_DIRECTION
    }
    const preset = raw as TranslationDirectionPreset
    return presetToDirection(preset)
  } catch {
    return DEFAULT_TRANSLATION_DIRECTION
  }
}

export function saveTranslationDirection(preset: TranslationDirectionPreset): void {
  try {
    localStorage.setItem(STORAGE_KEY, preset)
  } catch {
    // ignore
  }
}