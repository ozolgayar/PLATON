export type TranslationProviderName = 'browser' | 'libretranslate' | 'unavailable'

export type TranslationLanguage = 'auto' | 'ru' | 'en'

export type TranslationDirection = {
  sourceLanguage: TranslationLanguage
  targetLanguage: 'ru' | 'en'
}

export type TranslateInput = {
  text: string
  sourceLanguage: TranslationLanguage
  targetLanguage: 'ru' | 'en'
}

export type TranslateResult = {
  translatedText: string
  detectedSourceLanguage?: string
  targetLanguage: string
  provider: TranslationProviderName
}

export interface TranslationProvider {
  name: TranslationProviderName
  isAvailable(): boolean | Promise<boolean>
  translate(input: TranslateInput): Promise<TranslateResult>
}