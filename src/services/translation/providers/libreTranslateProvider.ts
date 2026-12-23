import type { TranslateInput, TranslateResult, TranslationProvider } from '../types'

function endpoint(): string | undefined {
  const url = import.meta.env.VITE_TRANSLATION_ENDPOINT?.trim()
  return url || undefined
}

export const libreTranslateProvider: TranslationProvider = {
  name: 'libretranslate',
  isAvailable() {
    return Boolean(endpoint())
  },
  async translate(input: TranslateInput): Promise<TranslateResult> {
    const base = endpoint()
    if (!base) {
      throw new Error('Переводчик не настроен')
    }
    const apiKey = import.meta.env.VITE_TRANSLATION_API_KEY?.trim()
    const body: Record<string, string> = {
      q: input.text,
      source: input.sourceLanguage === 'auto' ? 'auto' : input.sourceLanguage,
      target: input.targetLanguage,
      format: 'text',
    }
    if (apiKey) {
      body.api_key = apiKey
    }
    const url = base.endsWith('/') ? `${base}translate` : `${base}/translate`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      throw new Error('Сервис перевода недоступен')
    }
    const data = (await response.json()) as { translatedText?: string; detectedLanguage?: string }
    if (!data.translatedText) {
      throw new Error('Пустой ответ перевода')
    }
    return {
      translatedText: data.translatedText,
      detectedSourceLanguage: data.detectedLanguage,
      targetLanguage: input.targetLanguage,
      provider: 'libretranslate',
    }
  },
}