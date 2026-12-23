# 11. Этап 3 — Supabase runbook

## Предусловия (от владельца проекта)

1. Supabase project (dev).
2. `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` в `.env.local` (**не** `service_role`).
3. Подтверждение применения миграций.
4. Bucket **`source-files`** (private) — создаётся миграцией `0004_storage_source_files_bucket.sql`.

## Порядок apply (dev только)

1. Просмотреть [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql)
2. Просмотреть [`supabase/migrations/0002_helper_views_and_functions.sql`](../supabase/migrations/0002_helper_views_and_functions.sql)
3. Применить `0003_stage3_files_and_locator.sql` (source_files, entries.locator, profile trigger)
4. Применить `0004_storage_source_files_bucket.sql` (bucket + storage policies)
5. Применить `0005_grant_authenticated_table_access.sql` — **обязательно**: без `GRANT INSERT/SELECT … TO authenticated` PostgREST отдаёт `permission denied for table`, даже при корректных RLS-политиках
5. Supabase Dashboard → **Authentication → Providers → Email** → отключить **Confirm email** для dev.  
   Тогда после регистрации сразу есть `session`, приложение перенаправляет на главную и грузит workspace.  
   Если Confirm email **включён** — после sign up показывается «Проверьте почту», вход только после подтверждения.
6. `npm run dev` с `VITE_DATA_MODE=supabase` (или без mock при заданных URL/key)

CLI (пример):

```bash
supabase link --project-ref <ref>
supabase db push
```

## Env

| Переменная | Назначение |
|------------|------------|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Anon / publishable key |
| `VITE_DATA_MODE` | `mock` \| `supabase` |

## Архитектура клиента

- [`src/services/auth/AuthProvider.tsx`](../src/services/auth/AuthProvider.tsx) — сессия
- [`src/services/db/supabase/supabaseWorkspaceRepository.ts`](../src/services/db/supabase/supabaseWorkspaceRepository.ts) — CRUD + Storage
- [`src/services/db/mock/WorkspaceContext.tsx`](../src/services/db/mock/WorkspaceContext.tsx) — mock или cloud

Storage path: `{user_id}/{source_id}/{source_file_id}-{safe_filename}`

Signed URL TTL: 3600s (refresh в Reader до истечения).

## Manual QA

### Auth

- [ ] Регистрация / вход / выход
- [ ] F5 сохраняет сессию
- [ ] Без входа: баннер «Войдите для синхронизации», cloud mutations требуют auth

### Data

- [ ] Создать источник, фрагмент, заметку, тег
- [ ] Пользователь B не видит данные A (RLS)

### Files

- [ ] Upload PDF/EPUB → `source_files` + object в bucket
- [ ] Читать после F5 (signed URL)
- [ ] Replace / delete файла

## Источник (`sources`) и файл (`source_files`)

| Сущность | Назначение |
|----------|------------|
| **source** | Метаданные книги/статьи в библиотеке. Живёт отдельно от файла. |
| **source_file** | Вложение PDF/EPUB: строка в `source_files` + объект в bucket `source-files`. |

**Удалить файл** (на странице источника):

1. Удаляется объект в Storage (`storage.remove` по `storage_path`).
2. Строка `source_files` помечается `deleted_at` (soft-delete).
3. **Не** удаляются: `sources`, `entries`, `tags`, `entry_tags`, `entry_links`.

После удаления Reader не запрашивает signed URL — пустое состояние с ссылкой на источник. Фрагменты и заметки остаются в списках и в графе (узлы записей и связи).

Повторная загрузка создаёт **новую** строку `source_files`; старые фрагменты сохраняют `locator` со старым `sourceFileId`, новые — с новым.

**Скрыть источник** (`sources.deleted_at`):

- Отдельное действие с подтверждением; не вызывается при удалении файла.
- Hard delete `sources` в MVP не используется.
- `entries.source_id` в схеме: `ON DELETE SET NULL` — записи не каскадно удаляются при редком hard delete.
- В библиотеке скрытые источники не показываются (`deleted_at is null`); фрагменты остаются.

### QA: удаление файла

1. Создать источник, загрузить PDF, сохранить 2 фрагмента с тегами.
2. «Удалить файл» → подтверждение → toast, нет кнопки «Читать», текст про сохранённые фрагменты.
3. Проверить: источник и записи на месте; в Table Editor `source_files.deleted_at` задан; object в bucket удалён.
4. Reader: пустое состояние «файл не прикреплён или удалён».
5. Загрузить файл заново → чтение работает, новые фрагменты сохраняются.

### Reader

- [ ] PDF/EPUB из Storage, выделение, фрагмент с `locator`
- [ ] OCR локально, excerpt с `locator.ocr`
- [ ] Перевод — только popup, не в БД

### Security smoke

- [ ] Два аккаунта: изоляция tables
- [ ] Чужой storage path недоступен
- [ ] В клиенте нет `service_role`

## Риски

- Views/RPC из `0002` — проверить [`docs/08-supabase-views-rpc-stage3.md`](08-supabase-views-rpc-stage3.md) перед широким использованием RPC в UI
- Production migrations и bucket — отдельное подтверждение