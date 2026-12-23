import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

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

function copyIndexTo404(): Plugin {
  return {
    name: 'copy-index-to-404',
    closeBundle() {
      const distDir = path.resolve(rootDir, 'dist')
      const indexPath = path.join(distDir, 'index.html')
      const notFoundPath = path.join(distDir, '404.html')
      if (fs.existsSync(indexPath)) {
        fs.copyFileSync(indexPath, notFoundPath)
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, rootDir, '')
  // CI (GitHub Actions) sets VITE_* on process.env; loadEnv only reads .env files.
  const base = normalizeBasePath(
    process.env.VITE_APP_BASE_PATH ?? fileEnv.VITE_APP_BASE_PATH,
  )

  return {
    base,
    plugins: [react(), copyIndexTo404()],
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