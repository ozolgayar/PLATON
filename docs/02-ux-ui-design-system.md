# 02. UX/UI и дизайн-система

## Визуальное направление

Интерфейс должен быть минималистичным, спокойным, современным и удобным для продолжительной работы с текстом.

Ключевые качества:

- много воздуха;
- аккуратная типографика;
- ограниченная палитра;
- мягкие нейтральные поверхности;
- понятная иерархия;
- минимум декоративного шума;
- отсутствие ощущения корпоративной CRM.

## Дизайн-токены

Рекомендуемые CSS-переменные:

```css
:root {
  --color-bg: #f8f7f3;
  --color-surface: #ffffff;
  --color-surface-muted: #f0eee8;
  --color-text: #24231f;
  --color-text-muted: #74716a;
  --color-border: #e1ded6;
  --color-accent: #6f7d4f;
  --color-accent-hover: #5f6c44;
  --color-danger: #a9564d;
  --color-focus: #8a9664;

  --font-sans: Inter, Manrope, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-serif: Georgia, "Times New Roman", serif;

  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 18px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  --shadow-soft: 0 1px 2px rgba(30, 29, 25, 0.04);

  --content-max-width: 960px;
  --reading-width: 720px;
  --tap-target: 44px;
}
```

Палитра должна быть готова к будущей тёмной теме через токены, а не через жёстко зашитые цвета.

## Типографика

- Поддержка кириллицы обязательна.
- Основной текст: 16–18 px, line-height 1.55–1.7.
- Метаданные: 13–14 px, но не для важных действий.
- Заголовки умеренные, без гигантских размеров.
- Длина строки для чтения: примерно 60–80 символов.

## Layout (AppShell)

- `AppShell`: grid `sidebar | main`, sticky topbar, bottom nav до 768px.
- **`.app-container`** — одна колонка для top search, баннеров статуса и контента страниц (`max-width: --layout-max-width`, `margin-inline: auto`).
- **`PageLayout`** (`src/shared/layout/PageLayout.tsx`): обёртка страницы с `PageHeader` и `maxWidth`:
  - `default` — 960px;
  - `narrow` — 720px (формы, чтение деталей);
  - `wide` — 1280px (граф);
  - `full` — без лимита (при необходимости).
- Reader и Auth живут вне `AppShell` и не используют эту сетку.

Отступы страницы: `--page-padding-inline` / `--page-padding-block` на `shell__content`.

## Базовые компоненты

Нужны единые компоненты:

- Button;
- IconButton;
- Input;
- Textarea / Editor;
- Select / Combobox;
- TagChip;
- SourceCard;
- EntryCard;
- NoteCard;
- Modal / Drawer;
- SideNav;
- BottomNav;
- Toast;
- EmptyState;
- ErrorState;
- LoadingState;
- SearchInput;
- FilterBar.

## Карточки

### SourceCard

Показывает:

- title;
- author;
- type;
- publication_year;
- количество фрагментов;
- теги, если уместно.

### EntryCard для фрагмента

Показывает:

- текст фрагмента;
- источник и автора;
- страницу/позицию;
- комментарий;
- дату;
- теги.

### EntryCard для заметки

Показывает:

- title;
- короткий excerpt содержимого;
- дату изменения;
- теги;
- количество связей/backlinks, если уместно.

## UX-ограничения

- Не перегружать главную страницу статистикой.
- Не делать визуальный стиль похожим на админку.
- Не использовать яркие цвета как основные.
- Не использовать тяжёлые тени, градиенты и лишние рамки.
- Не показывать фиктивные кнопки, которые ничего не делают.

## Empty states

Пустые состояния должны помогать действовать:

- «Фрагментов пока нет. Добавьте первый фрагмент из книги или статьи.»
- «Заметок пока нет. Создайте первую мысль.»
- «Источников пока нет. Добавьте книгу, статью или публикацию.»

## Mobile UX

- Основные действия должны быть доступны большим пальцем.
- Нижняя навигация допустима и предпочтительна для ключевых разделов.
- Модальные окна на mobile лучше превращать в bottom sheet или полноэкранный экран.
- Поля ввода должны занимать доступную ширину.
- Минимальный размер интерактивной области — 44 px.
