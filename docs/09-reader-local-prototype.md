# 09. Локальный reader (PDF/EPUB) — прототип Этапа 2

## Назначение

Тестовый сценарий чтения документов **без Supabase** и без загрузки в Storage. Файлы живут только в браузере текущей сессии.

## Библиотеки

| Пакет | Роль |
|-------|------|
| `pdfjs-dist` | Рендер PDF, текстовый слой для выделения, worker через `pdf.worker.min.mjs` |
| `epubjs` | Рендер EPUB в iframe, навигация prev/next, CFI location |
| `tesseract.js` | Локальный OCR для PDF-страниц без текстового слоя |

Worker PDF настраивается в [`src/modules/reader/pdfSetup.ts`](../src/modules/reader/pdfSetup.ts).

## Поток данных (mock)

1. На странице источника блок **«Документ»** → выбор файла → `attachSourceFile(sourceId, file)`.
2. Создаётся `SourceFile` с `objectUrl` (`URL.createObjectURL`) в `workspace.sourceFiles`.
3. Маршрут `/sources/:sourceId/read` → `PdfReader` или `EpubReader`.
4. Выделение текста → **«Сохранить фрагмент»** → `SaveSelectionSheet` → `createExcerptFromSelection`.
5. Запись `entry` с `locator` (PDF: page + `sourceFileId`; EPUB: `cfi`, `chapter`, `position`).

## Locator

См. типы `EntryLocator` в [`src/services/db/types.ts`](../src/services/db/types.ts).

- **PDF:** `{ type: 'pdf', sourceFileId, page?, selectedText?, ocr?, manual? }`, `entry.page` — номер страницы строкой.
- **EPUB:** `{ type: 'epub', sourceFileId, cfi?, chapter?, selectedText? }`, `entry.position` — CFI (если есть).

Переименование заметок/источников не ломает locator: связь через `sourceFileId` и `entry.id`.

## Ограничения тестового режима

- Файлы **не сохраняются между перезагрузками** страницы (нет IndexedDB persistence).
- Максимальный размер файла в прототипе: **80 МБ** (мягкое предупреждение в UI).
- EPUB: CFI упрощённо; глава берётся из TOC при наличии, иначе — заголовок источника.
- Файлы **не коммитятся** в репозиторий (см. `.gitignore`).

## OCR (PDF, локально)

Скан-страницы без текстового слоя: в `PdfReader` показывается блок **«Распознать страницу»** ([`PdfOcrPanel`](../src/modules/reader/PdfOcrPanel.tsx), [`pdfOcr.ts`](../src/modules/reader/pdfOcr.ts)).

- OCR только **по клику**, только **текущая страница**, в браузере через **Tesseract.js** (без сервера и внешних API).
- Языки: `eng`, `rus`, `rus+eng` (по умолчанию `rus+eng`).
- Для распознавания рендерится отдельный canvas с масштабом ~2.5× (`OCR_RENDER_SCALE`).
- После OCR текст редактируется и сохраняется как фрагмент (`locator.ocr: true`) или вручную (`locator.manual: true`).
- Worker и language data Tesseract загружаются при первом запуске OCR (нужен интернет для первой загрузки wasm/lang).

### Ограничения OCR

- Медленно на больших/плотных страницах.
- Качество зависит от качества скана; рукопись не гарантируется.
- Не распознаём всю книгу и не ставим в очередь страницы.
- Результат OCR не переживает перезагрузку вкладки, пока не сохранён как фрагмент в mock-store.

## Этап 3/4 (production)

- Загрузка в **Supabase Storage**, `sources.file_path` из SQL-схемы.
- Signed URL или скачивание через клиент с RLS.
- Метаданные `SourceFile` в БД; бинарники не в Postgres.
- Синхронизация `locator` с полями `entries` при миграции mock → Supabase.
- Опционально: IndexedDB/Dexie для офлайн-кэша после стабильного online-потока.

## Проверка вручную

### Быстрый путь (рекомендуется)

1. **Источники** → **Добавить источник**.
2. **Выбрать PDF/EPUB** → при необходимости поправить название → **Создать и читать**.
3. Выделить текст → **Сохранить фрагмент** (комментарий, теги). Отдельные **заметки** — раздел «Заметки» (свободные мысли без привязки к файлу).

### PDF (через страницу источника)

1. Источники → открыть источник → **Добавить PDF/EPUB** → выбрать `.pdf`.
2. **Читать** → листать страницы, выделить текст → **Сохранить фрагмент** → комментарий/теги → **Сохранить**.
3. Проверить `/excerpts` и блок фрагментов на странице источника.

### EPUB

1. Прикрепить `.epub` к источнику → **Читать**.
2. Навигация **Назад / Вперёд**, выделение в тексте главы → сохранить фрагмент.
3. Убедиться, что `position`/locator заполнены при наличии CFI.