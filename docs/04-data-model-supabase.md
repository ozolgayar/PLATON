# 04. Модель данных Supabase/PostgreSQL

## Основной подход

Используется PostgreSQL в Supabase. Все пользовательские данные должны быть изолированы по `user_id`. Для идентификаторов используется UUID.

Фрагменты и заметки хранятся в единой таблице `entries`, чтобы упростить:

- теги;
- связи;
- backlinks;
- поиск;
- граф.

## Таблицы

### profiles

Профиль пользователя, связанный с `auth.users`.

Поля:

- `id uuid primary key`;
- `user_id uuid references auth.users(id)`;
- `display_name text`;
- `created_at timestamptz`;
- `updated_at timestamptz`.

### sources

Источники: книги, статьи, публикации и другие материалы.

Поля:

- `id uuid primary key`;
- `user_id uuid references auth.users(id)`;
- `title text not null`;
- `author text`;
- `type text not null`;
- `publication_year int`;
- `url text`;
- `description text`;
- `file_path text` — **deprecated**; для PDF/EPUB используйте `source_files`;
- `created_at timestamptz`;
- `updated_at timestamptz`;
- `deleted_at timestamptz`.

### entries

Единая таблица для фрагментов и заметок.

Поля:

- `id uuid primary key`;
- `user_id uuid references auth.users(id)`;
- `source_id uuid nullable references sources(id) on delete set null`;
- `type text not null check (type in ('excerpt', 'note'))`;
- `title text`;
- `content text not null`;
- `comment text`;
- `page text`;
- `position text`;
- `locator jsonb` — позиция в reader (pdf page, epub cfi, `ocr` flag), см. тип `EntryLocator` в приложении;
- `created_at timestamptz`;
- `updated_at timestamptz`;
- `deleted_at timestamptz`.

Правила:

- `source_id` обязателен не всегда: заметка может быть независимой.
- Для `excerpt` источник желателен, но можно разрешить nullable для быстрого сохранения и последующего связывания.
- При удалении источника записи не удаляются автоматически.

### source_files

Метаданные PDF/EPUB в private Storage (бинарник не в Postgres).

Поля (см. миграцию `0003`): `user_id`, `source_id`, `storage_bucket`, `storage_path`, `original_file_name`, `mime_type`, `file_size`, `file_type`, timestamps, optional `deleted_at`.

Один активный файл на источник (partial unique index).

### tags

Пользовательские теги.

Поля:

- `id uuid primary key`;
- `user_id uuid references auth.users(id)`;
- `name text not null`;
- `color text`;
- `created_at timestamptz`;
- `updated_at timestamptz`.

Ограничение:

- уникальность нормализованного имени тега в рамках пользователя.

### entry_tags

Связь многие-ко-многим между `entries` и `tags`.

Поля:

- `entry_id uuid references entries(id) on delete cascade`;
- `tag_id uuid references tags(id) on delete cascade`;
- primary key (`entry_id`, `tag_id`).

### entry_links

Направленные связи между записями.

Поля:

- `id uuid primary key`;
- `user_id uuid references auth.users(id)`;
- `source_entry_id uuid references entries(id) on delete cascade`;
- `target_entry_id uuid references entries(id) on delete cascade`;
- `relation_type text not null default 'reference'`;
- `created_at timestamptz`.

Ограничения:

- `source_entry_id <> target_entry_id`;
- уникальность пары `source_entry_id`, `target_entry_id`, `relation_type`.

## Backlinks

Backlinks не хранятся отдельно. Запрос:

```sql
select *
from entry_links
where target_entry_id = :entry_id;
```

## Внутренние ссылки `[[...]]`

В UI пользователь видит ссылку по названию. В данных связь должна быть сохранена по `target_entry_id`.

Рекомендуемый подход:

- хранить текст заметки в `entries.content`;
- при выборе из автодополнения вставлять в текст стабильный markdown-like token, например `[[note-title|uuid]]`, или хранить отдельную структуру editor document, если выбран редактор с rich model;
- отображение можно делать человекочитаемым;
- при сохранении синхронизировать `entry_links`.

Важно: переименование заметки не должно ломать связь.

## Поиск

На MVP можно начать с `ilike` по нескольким полям и индексами. Затем добавить full-text search.

Поля поиска:

- `sources.title`;
- `sources.author`;
- `entries.title`;
- `entries.content`;
- `entries.comment`;
- `tags.name`.

## Совместная встречаемость тегов

Связанные теги на странице тега можно вычислять через `entry_tags`:

- найти записи с текущим тегом;
- найти другие теги на этих же записях;
- отсортировать по count.

Не представлять это как доказанную смысловую связь, только как тематическое пересечение.
