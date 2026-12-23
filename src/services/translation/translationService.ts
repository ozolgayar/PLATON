import { browserTranslationProvider } from './providers/browserTranslationProvider'
import { libreTranslateProvider } from './providers/libreTranslateProvider'
import { unavailableProvider } from './providers/unavailableProvider'
import type { TranslateInput, TranslateResult, TranslationProvider } from './types'

async function resolveProvider(): Promise<TranslationProvider> {
  if (await libreTranslateProvider.isAvailable()) {
    return libreTranslateProvider
  }
  if (await browserTranslationProvider.isAvailable()) {
    return browserTranslationProvider
  }
  return unavailableProvider
}

export async function translateText(input: TranslateInput): Promise<TranslateResult> {
  const provider = await resolveProvider()
  if (provider.name === 'unavailable') {
    throw new Error('Переводчик не настроен')
  }
  return provider.translate(input)
}

export async function isTranslationConfigured(): Promise<boolean> {
  const provider = await resolveProvider()
  return provider.name !== 'unavailable'
}