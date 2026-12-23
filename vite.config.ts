import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const rootDir = import.meta.dirname

function normalizeBasePath(raw: string | undefined): string {
  const trimmed = raw?.trim()
  if (!trimmed) {
    return '/'
  }
  let base = trimmed
  if (!base.startsWith('/')) {
    base = `/${base}`
  }
  if (!base.endsWith('/')) {
    base = `${base}/`
  }
  return base
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, '')
  const base = normalizeBasePath(env.VITE_APP_BASE_PATH)

  return {
    base,
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      open: true,
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, './src'),
      },
    },
  }
})