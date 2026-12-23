# 08. Supabase views/RPC перед Этапом 3

Перед применением миграций к dev/staging Supabase и подключением клиента проверить:

## Views `active_sources` / `active_entries`

В PostgreSQL 15+ views по умолчанию могут выполняться с правами владельца (behavior зависит от версии и `security_invoker`).

Действия:

1. После apply миграций выполнить запрос от имени authenticated user A и убедиться, что строки user B не видны.
2. Если RLS обходится — переопределить view с `security_invoker = true` (PG15+) или убрать views и фильтровать `deleted_at is null` в запросах приложения.

## RPC `search_user_workspace` / `related_tags`

- Убедиться, что функции не объявлены как `SECURITY DEFINER` без жёсткой проверки `auth.uid()`.
- Проверить `GRANT EXECUTE` только для `authenticated`.
- Прогнать сценарии: пользователь не видит чужие sources/entries/tags через RPC.

## Чеклист

- [ ] RLS включён на базовых таблицах (0001).
- [ ] Views не раскрывают чужие данные.
- [ ] RPC возвращают только данные текущего пользователя.
- [ ] В клиенте нет `service_role` key.