import type { TranslationProvider } from '../types'

export const unavailableProvider: TranslationProvider = {
  name: 'unavailable',
  isAvailable() {
    return true
  },
  async translate() {
    throw new Error('Переводчик не настроен')
  },
}