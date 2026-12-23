import type { TranslateInput, TranslateResult, TranslationProvider } from '../types'

type TranslatorInstance = {
  translate(text: string): Promise<string>
}

type TranslatorFactory = {
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorInstance>
}

function getTranslatorFactory(): TranslatorFactory | undefined {
  const global = globalThis as { Translator?: TranslatorFactory }
  return global.Translator
}

function mapLanguage(lang: TranslateInput['sourceLanguage']): string {
  if (lang === 'auto') {
    return 'en'
  }
  return lang
}

export const browserTranslationProvider: TranslationProvider = {
  name: 'browser',
  async isAvailable() {
    return Boolean(getTranslatorFactory())
  },
  async translate(input: TranslateInput): Promise<TranslateResult> {
    const factory = getTranslatorFactory()
    if (!factory) {
      throw new Error('Browser Translation API недоступен')
    }
    const source =
      input.sourceLanguage === 'auto' ? mapLanguage('en') : input.sourceLanguage
    const translator = await factory.create({
      sourceLanguage: source,
      targetLanguage: input.targetLanguage,
    })
    const translatedText = await translator.translate(input.text)
    return {
      translatedText,
      detectedSourceLanguage: input.sourceLanguage === 'auto' ? undefined : input.sourceLanguage,
      targetLanguage: input.targetLanguage,
      provider: 'browser',
    }
  },
}