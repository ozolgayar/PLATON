# 06. Шаблон первого ответа Cursor после изучения проекта

Cursor должен использовать этот шаблон после анализа репозитория.

```md
# Анализ проекта и предложение архитектуры

## 1. Что уже есть в проекте

- Framework/build tool:
- Language:
- Styling:
- Routing:
- State management:
- Existing components:
- Existing Supabase integration:
- Existing PWA/offline code:
- Tests/tools:

## 2. Что предлагаю использовать

### Frontend

Предлагаю использовать: ...

Почему:
- ...

Альтернативы:
- ...

### Backend/data

Предлагаю использовать Supabase:
- PostgreSQL;
- Auth;
- Storage later;
- RLS.

### Local cache

Предлагаю подготовить IndexedDB layer через ...

## 3. Архитектура

Предлагаемая структура папок:

```text
...
```

Слои:
- UI:
- domain/application:
- data access:
- infrastructure:

## 4. Модель данных

Подтверждаю/предлагаю изменить:
- profiles:
- sources:
- entries:
- tags:
- entry_tags:
- entry_links:

Причины изменений, если есть:
- ...

## 5. Библиотеки

- ... — зачем нужна.
- ... — почему не избыточна.

## 6. Риски и спорные решения

- ...

## 7. Что нужно от владельца проекта

- Создать Supabase project.
- Передать Supabase URL и anon key через env.
- Подтвердить визуальное направление.
- Подтвердить применение миграций.

## 8. План следующего этапа

1. ...
2. ...
3. ...

## 9. Подтверждение

Готов перейти к Этапу 2 после вашего подтверждения.
```
