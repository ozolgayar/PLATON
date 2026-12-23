# 13. GitHub Pages deploy

Публикация фронтенда PLATON (Vite + React) на **GitHub Pages** через **GitHub Actions**.  
Репозиторий: [ozolgayar/PLATON](https://github.com/ozolgayar/PLATON)

## Что учитывает сборка

| Параметр | Локально | GitHub Pages |
|----------|----------|----------------|
| `VITE_APP_BASE_PATH` | пусто → `base: '/'` | `/${{ repository.name }}/` → `/PLATON/` |
| Router | `BrowserRouter` + `basename` (`/PLATON/`) | + `404.html` (копия `index.html` при сборке) |
| Supabase | `.env.local` | Variables в GitHub Actions |
| `VITE_DATA_MODE` | `mock` или `supabase` | `supabase` в workflow |

Секреты **не** коммитить: только `.env.example` с пустыми полями.

## 1. Создать репозиторий и первый push

Если папка ещё не git-репозиторий:

```bash
git init
git add .
git commit -m "Initial PLATON app"
git branch -M main
git remote add origin https://github.com/ozolgayar/PLATON.git
git push -u origin main
```

Если remote уже настроен:

```bash
git add .
git commit -m "Prepare GitHub Pages deployment"
git push
```

Перед `git add` убедитесь, что **нет** `.env.local` в индексе:

```bash
git check-ignore -v .env.local
git status
```

## 2. GitHub Variables / Secrets

Добавьте в **одном** из мест (имена **точно** как ниже):

1. **Repository** → Settings → Secrets and variables → Actions → **Repository variables** (или Secrets), или  
2. **Environments → github-pages** → Environment variables (или Secrets).

Оба job (`build` и `deploy`) используют environment `github-pages`, поэтому переменные в environment тоже подхватываются.

| Name | Example / value |
|------|------------------|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` (anon / publishable) |

Имена **строго** `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` — не `PLATON`, не `NEWV`, не без префикса `VITE_`.
| `VITE_DATA_MODE` | `supabase` (в workflow уже задано; variable не обязательна) |
| `VITE_APP_BASE_PATH` | **не нужна в Variables** — workflow задаёт `/PLATON/` из имени репозитория |
| `VITE_TRANSLATION_ENDPOINT` | опционально |
| `VITE_TRANSLATION_API_KEY` | опционально, не production-секреты |

**Не добавлять:** `service_role`, приватные платные API keys.

Можно дублировать чувствительные значения в **Secrets** и подставить в workflow — для anon key это не даёт реальной защиты в static SPA.

## 3. Включить GitHub Pages (обязательно до деплоя)

Если workflow падает на шаге **Setup Pages** / **Configure GitHub Pages** с ошибкой про Pages site — источник публикации ещё не настроен.

1. Repo → **Settings → Pages**
2. **Build and deployment → Source:** выберите **GitHub Actions** (не «Deploy from a branch»)
3. Сохраните и сделайте **Re-run** workflow **Deploy to GitHub Pages** (или push в `main`)

Без этого шага `actions/configure-pages` завершится с ошибкой, deploy не запустится.

Ожидаемый URL:

`https://ozolgayar.github.io/PLATON/`

Маршруты: `https://ozolgayar.github.io/PLATON/sources`, `…/graph`, и т.д.

## 4. Supabase Auth → URL Configuration

**Authentication → URL Configuration**

**Site URL:**

`https://ozolgayar.github.io/PLATON/`

**Redirect URLs** (добавить все нужные):

```
https://ozolgayar.github.io/PLATON/**
http://localhost:5173/**
http://127.0.0.1:5173/**
```

Для локальной проверки «как на Pages»:

```bash
VITE_APP_BASE_PATH=/PLATON/ VITE_DATA_MODE=supabase npm run build
npm run preview
```

Откройте `http://127.0.0.1:4173/PLATON/`

## 5. Проверка после деплоя

- [ ] Главная открывается без белого экрана (DevTools → Network: JS/CSS с префиксом `/PLATON/assets/…`)
- [ ] `/#/auth` — вход / регистрация
- [ ] После входа — источники, Reader, Graph, OCR, перевод (popup)
- [ ] F5 на `/PLATON/graph` — без 404 (SPA `404.html`)
- [ ] Два аккаунта — RLS изолирует данные

## Troubleshooting

### Белый экран

- В консоли: 404 на `/assets/…` → неверный **base** (проверьте `VITE_APP_BASE_PATH`, для repo `PLATON` должно быть `/PLATON/`).
- Пустые `VITE_SUPABASE_*` при `VITE_DATA_MODE=supabase` → задайте Variables и перезапустите workflow.

### 404 при refresh

Убедитесь, что в `dist` есть **`404.html`** (создаётся при `npm run build` — копия `index.html`). Без него GitHub не отдаст SPA на глубоких URL вроде `/PLATON/sources`.

### Auth не возвращает в приложение

- Проверьте **Site URL** и **Redirect URLs** в Supabase.
- URL должен совпадать с регистром имени репо: `/PLATON/`.
- Email confirmation: ссылка из письма должна вести на Site URL.

### Сборка в Actions падает

- `npm ci` требует актуальный `package-lock.json` в репозитории.
- Логи job **Build** → исправить TypeScript/Vite ошибки локально (`npm run build`).

### «Configure GitHub Pages» / Setup Pages failed

- **Settings → Pages → Source:** must be **GitHub Actions**.
- Затем **Actions** → **Deploy to GitHub Pages** → **Re-run all jobs**.

## Security checklist (публичный repo)

- [ ] `.env.local` в `.gitignore`, не в git
- [ ] Нет `service_role` в `src/` и env
- [ ] Нет захардкоженных API keys
- [ ] Anon key только с **RLS** на всех пользовательских таблицах

## Workflow

Файл: [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)

Trigger: `push` → `main`  
Actions: `checkout` → `setup-node` → `npm ci` → `npm run build` → `configure-pages` → `upload-pages-artifact` → `deploy-pages`  
Environment: `github-pages`