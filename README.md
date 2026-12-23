# PLATON

Минималистичное веб-приложение для личной интеллектуальной работы: источники, фрагменты, заметки, теги и связи.

Стек: **Vite + React + TypeScript**, React Router, plain CSS с дизайн-токенами, mock-репозитории на Этапе 2.

## Запуск

```bash
npm install
npm run dev
```

Сборка: `npm run build`.

## Документация

Требования и этапы — в `CURSOR_BRIEF.md` и папке `docs/`. Supabase подключать только после утверждения интерфейса (Этап 3). Перед Этапом 3 см. `docs/08-supabase-views-rpc-stage3.md`.

## Состав

- `CURSOR_BRIEF.md` — главная инструкция для Cursor.
- `.cursor/rules/project-rules.mdc` — правила проекта для Cursor.
- `.env.example` — пример переменных окружения.
- `docs/00-project-overview.md` — обзор продукта.
- `docs/01-architecture-and-stack.md` — архитектура и стек.
- `docs/02-ux-ui-design-system.md` — дизайн-система.
- `docs/03-responsive-prototype-checklist.md` — адаптивная проверка.
- `docs/04-data-model-supabase.md` — модель данных.
- `docs/05-implementation-plan.md` — этапы реализации.
- `docs/06-cursor-first-response-template.md` — шаблон первого ответа Cursor.
- `docs/07-quality-checklist.md` — чеклист качества.
- `supabase/migrations/0001_initial_schema.sql` — начальная схема БД и RLS.
- `supabase/migrations/0002_helper_views_and_functions.sql` — вспомогательные views/functions.

## Важно

SQL-миграции нужно проверить и согласовать перед применением к production Supabase-проекту.
