-- Initial schema for personal intellectual workspace
-- Review before applying to any production Supabase project.

create extension if not exists "pgcrypto";

-- Optional helper for updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text,
  type text not null default 'other' check (type in ('book', 'article', 'publication', 'other')),
  publication_year int check (publication_year is null or (publication_year >= 0 and publication_year <= 3000)),
  url text,
  description text,
  file_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  type text not null check (type in ('excerpt', 'note')),
  title text,
  content text not null,
  comment text,
  page text,
  position text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint entries_note_or_excerpt_shape check (
    (type = 'note' and title is not null)
    or
    (type = 'excerpt')
  )
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  normalized_name text generated always as (lower(trim(name))) stored,
  constraint tags_name_not_blank check (length(trim(name)) > 0),
  constraint tags_user_normalized_name_unique unique (user_id, normalized_name)
);

create table if not exists public.entry_tags (
  entry_id uuid not null references public.entries(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, tag_id)
);

create table if not exists public.entry_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_entry_id uuid not null references public.entries(id) on delete cascade,
  target_entry_id uuid not null references public.entries(id) on delete cascade,
  relation_type text not null default 'reference',
  created_at timestamptz not null default now(),
  constraint entry_links_no_self_link check (source_entry_id <> target_entry_id),
  constraint entry_links_unique unique (source_entry_id, target_entry_id, relation_type)
);

-- Indexes
create index if not exists profiles_user_id_idx on public.profiles(user_id);

create index if not exists sources_user_id_idx on public.sources(user_id);
create index if not exists sources_user_active_idx on public.sources(user_id, created_at desc) where deleted_at is null;
create index if not exists sources_title_idx on public.sources using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(author, '')));

create index if not exists entries_user_id_idx on public.entries(user_id);
create index if not exists entries_source_id_idx on public.entries(source_id);
create index if not exists entries_user_type_idx on public.entries(user_id, type);
create index if not exists entries_user_active_idx on public.entries(user_id, updated_at desc) where deleted_at is null;
create index if not exists entries_content_idx on public.entries using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, '') || ' ' || coalesce(comment, '')));

create index if not exists tags_user_id_idx on public.tags(user_id);
create index if not exists tags_user_name_idx on public.tags(user_id, normalized_name);

create index if not exists entry_tags_tag_id_idx on public.entry_tags(tag_id);
create index if not exists entry_tags_entry_id_idx on public.entry_tags(entry_id);

create index if not exists entry_links_user_id_idx on public.entry_links(user_id);
create index if not exists entry_links_source_idx on public.entry_links(source_entry_id);
create index if not exists entry_links_target_idx on public.entry_links(target_entry_id);

-- updated_at triggers
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_sources_updated_at
before update on public.sources
for each row execute function public.set_updated_at();

create trigger set_entries_updated_at
before update on public.entries
for each row execute function public.set_updated_at();

create trigger set_tags_updated_at
before update on public.tags
for each row execute function public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.sources enable row level security;
alter table public.entries enable row level security;
alter table public.tags enable row level security;
alter table public.entry_tags enable row level security;
alter table public.entry_links enable row level security;

-- profiles policies
create policy "profiles_select_own"
on public.profiles for select
to authenticated
using (user_id = auth.uid());

create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (user_id = auth.uid());

create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- sources policies
create policy "sources_select_own"
on public.sources for select
to authenticated
using (user_id = auth.uid());

create policy "sources_insert_own"
on public.sources for insert
to authenticated
with check (user_id = auth.uid());

create policy "sources_update_own"
on public.sources for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "sources_delete_own"
on public.sources for delete
to authenticated
using (user_id = auth.uid());

-- entries policies
create policy "entries_select_own"
on public.entries for select
to authenticated
using (user_id = auth.uid());

create policy "entries_insert_own"
on public.entries for insert
to authenticated
with check (user_id = auth.uid());

create policy "entries_update_own"
on public.entries for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "entries_delete_own"
on public.entries for delete
to authenticated
using (user_id = auth.uid());

-- tags policies
create policy "tags_select_own"
on public.tags for select
to authenticated
using (user_id = auth.uid());

create policy "tags_insert_own"
on public.tags for insert
to authenticated
with check (user_id = auth.uid());

create policy "tags_update_own"
on public.tags for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "tags_delete_own"
on public.tags for delete
to authenticated
using (user_id = auth.uid());

-- entry_tags policies
-- Access is allowed only when both linked entry and tag belong to the current user.
create policy "entry_tags_select_own"
on public.entry_tags for select
to authenticated
using (
  exists (select 1 from public.entries e where e.id = entry_id and e.user_id = auth.uid())
  and
  exists (select 1 from public.tags t where t.id = tag_id and t.user_id = auth.uid())
);

create policy "entry_tags_insert_own"
on public.entry_tags for insert
to authenticated
with check (
  exists (select 1 from public.entries e where e.id = entry_id and e.user_id = auth.uid())
  and
  exists (select 1 from public.tags t where t.id = tag_id and t.user_id = auth.uid())
);

create policy "entry_tags_delete_own"
on public.entry_tags for delete
to authenticated
using (
  exists (select 1 from public.entries e where e.id = entry_id and e.user_id = auth.uid())
  and
  exists (select 1 from public.tags t where t.id = tag_id and t.user_id = auth.uid())
);

-- entry_links policies
create policy "entry_links_select_own"
on public.entry_links for select
to authenticated
using (user_id = auth.uid());

create policy "entry_links_insert_own"
on public.entry_links for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (select 1 from public.entries e where e.id = source_entry_id and e.user_id = auth.uid())
  and exists (select 1 from public.entries e where e.id = target_entry_id and e.user_id = auth.uid())
);

create policy "entry_links_update_own"
on public.entry_links for update
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and exists (select 1 from public.entries e where e.id = source_entry_id and e.user_id = auth.uid())
  and exists (select 1 from public.entries e where e.id = target_entry_id and e.user_id = auth.uid())
);

create policy "entry_links_delete_own"
on public.entry_links for delete
to authenticated
using (user_id = auth.uid());
