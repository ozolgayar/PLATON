-- Stage 3: source_files, entry locator, profile bootstrap, view hardening
-- Review before applying. Do not apply to production without explicit approval.

-- entries.locator stores pdf/epub reader position (jsonb); translations are NOT stored.
alter table public.entries
  add column if not exists locator jsonb;

comment on column public.entries.locator is 'Reader position: pdf page/cfi, ocr flags, sourceFileId. App-validated JSON.';

-- sources.file_path is deprecated; new uploads use source_files.storage_path.
comment on column public.sources.file_path is 'Deprecated: use source_files for Storage paths.';

create table if not exists public.source_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  storage_bucket text not null,
  storage_path text not null,
  original_file_name text not null,
  mime_type text not null,
  file_size bigint,
  file_type text not null check (file_type in ('pdf', 'epub', 'other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint source_files_storage_path_unique unique (storage_bucket, storage_path),
  constraint source_files_name_not_blank check (length(trim(original_file_name)) > 0)
);

create index if not exists source_files_user_id_idx on public.source_files(user_id);
create index if not exists source_files_source_id_idx on public.source_files(source_id);
create index if not exists source_files_user_source_idx on public.source_files(user_id, source_id);

create unique index if not exists source_files_one_active_per_source_idx
  on public.source_files(source_id)
  where deleted_at is null;

create trigger set_source_files_updated_at
before update on public.source_files
for each row execute function public.set_updated_at();

alter table public.source_files enable row level security;

create policy "source_files_select_own"
on public.source_files for select
to authenticated
using (user_id = (select auth.uid()));

create policy "source_files_insert_own"
on public.source_files for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.sources s
    where s.id = source_id
      and s.user_id = (select auth.uid())
      and s.deleted_at is null
  )
);

create policy "source_files_update_own"
on public.source_files for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.sources s
    where s.id = source_id
      and s.user_id = (select auth.uid())
  )
);

create policy "source_files_delete_own"
on public.source_files for delete
to authenticated
using (user_id = (select auth.uid()));

-- Profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Harden helper views (PG15+); skip if unsupported — run manually on older PG.
do $$
begin
  execute 'create or replace view public.active_sources with (security_invoker = true) as
    select * from public.sources where deleted_at is null';
  execute 'create or replace view public.active_entries with (security_invoker = true) as
    select * from public.entries where deleted_at is null';
exception
  when others then
    raise notice 'Could not set security_invoker on views: %', sqlerrm;
end;
$$;

grant select on public.source_files to authenticated;
grant usage on schema public to authenticated;