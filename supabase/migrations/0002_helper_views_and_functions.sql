-- Optional helper views/functions for search, tag pages and graph data.
-- Review and adapt after the application queries are finalized.

create or replace view public.active_sources as
select *
from public.sources
where deleted_at is null;

create or replace view public.active_entries as
select *
from public.entries
where deleted_at is null;

-- Search helper. RLS on underlying tables still applies in Supabase for normal queries,
-- but review security behavior before exposing RPC broadly.
create or replace function public.search_user_workspace(search_query text)
returns table (
  entity_type text,
  entity_id uuid,
  title text,
  snippet text,
  updated_at timestamptz
)
language sql
stable
as $$
  select
    'source'::text as entity_type,
    s.id as entity_id,
    s.title,
    coalesce(s.author, s.description, '') as snippet,
    s.updated_at
  from public.sources s
  where s.user_id = auth.uid()
    and s.deleted_at is null
    and (
      s.title ilike '%' || search_query || '%'
      or coalesce(s.author, '') ilike '%' || search_query || '%'
      or coalesce(s.description, '') ilike '%' || search_query || '%'
    )

  union all

  select
    e.type as entity_type,
    e.id as entity_id,
    coalesce(e.title, left(e.content, 80)) as title,
    coalesce(e.comment, left(e.content, 160)) as snippet,
    e.updated_at
  from public.entries e
  where e.user_id = auth.uid()
    and e.deleted_at is null
    and (
      coalesce(e.title, '') ilike '%' || search_query || '%'
      or e.content ilike '%' || search_query || '%'
      or coalesce(e.comment, '') ilike '%' || search_query || '%'
    )

  union all

  select
    'tag'::text as entity_type,
    t.id as entity_id,
    t.name as title,
    ''::text as snippet,
    t.updated_at
  from public.tags t
  where t.user_id = auth.uid()
    and t.name ilike '%' || search_query || '%'

  order by updated_at desc;
$$;

create or replace function public.related_tags(input_tag_id uuid)
returns table (
  tag_id uuid,
  name text,
  color text,
  shared_entries_count bigint
)
language sql
stable
as $$
  select
    t.id as tag_id,
    t.name,
    t.color,
    count(*) as shared_entries_count
  from public.entry_tags et_current
  join public.entry_tags et_other on et_other.entry_id = et_current.entry_id
  join public.tags t on t.id = et_other.tag_id
  where et_current.tag_id = input_tag_id
    and et_other.tag_id <> input_tag_id
    and t.user_id = auth.uid()
  group by t.id, t.name, t.color
  order by shared_entries_count desc, t.name asc;
$$;
