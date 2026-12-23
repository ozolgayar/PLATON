# 10. Inline-перевод при чтении (локальный прототип)

## Назначение

**Временная подсказка** при чтении PDF / EPUB / OCR: выделили текст — рядом появился компактный popup с переводом. Перевод **не сохраняется** в `entries` и не является частью фрагмента.

Отдельно, по желанию:

- **Фрагмент** — сохранить **оригинальный** выделенный текст как excerpt (`SaveSelectionSheet`);
- **Заметка** — создать note из оригинала (`CreateNoteFromSelectionSheet`).

Кнопки «Сохранить с переводом» и поле `translations` в Entry **нет**.

## UX

| Длина выделения | Поведение |
|-----------------|-----------|
| 0 | Popup не показывается |
| 1–800 | Автоперевод после debounce ~400 ms |
| 801–3000 | Popup + кнопка «Перевести» |
| >3000 | Короткое предупреждение; доступны «Фрагмент» и «Заметка» |

Popup: без затемнения экрана, ширина ~340px на desktop, на mobile — компактная панель снизу. Действия: **Фрагмент**, **Заметка**, **Скопировать**, **Закрыть**.

## PDF: выделение текста

- Text layer совпадает с canvas по размеру (inline `width`/`height` в px, без CSS-масштабирования только canvas).
- `user-select: text`, `pointer-events` на text layer.
- **Двойной щелчок** по слову или **Alt/Ctrl+клик** — выбор слова и popup (`usePdfWordSelection`).

Многоколоночные PDF могут вести себя неидеально при drag-выделении; перевод одного слова через double-click — основной fallback.

## Providers

[`src/services/translation/`](../src/services/translation/): LibreTranslate (`VITE_TRANSLATION_ENDPOINT`) → Browser API → unavailable («Переводчик не настроен»). Фрагмент/заметка работают и без перевода.

```env
VITE_TRANSLATION_ENDPOINT=
VITE_TRANSLATION_API_KEY=
```

Не храните production secrets в клиенте; для prod — **Supabase Edge Function** / proxy.

## Ограничения

- Перевод зависит от provider и сети
- Вся книга не переводится
- Перевод не персистится в mock-store

## Проверка

1. PDF с текстом: double-click по слову → popup → перевод (если endpoint/API есть).
2. Выделить фразу → «Фрагмент» / «Заметка» сохраняют **оригинал**.
3. EPUB: выделение в iframe, текст не теряется при клике по popup.
4. OCR: выделение в textarea результата.
5. Mobile 360/390px: панель снизу, кнопки ≥44px.