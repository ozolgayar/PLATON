-- Private bucket for PDF/EPUB source documents (Stage 3)
-- Apply after 0003. Create bucket + RLS on storage.objects.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'source-files',
  'source-files',
  false,
  52428800,
  array['application/pdf', 'application/epub+zip', 'application/octet-stream']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Path pattern: {user_id}/{source_id}/{source_file_id}-{filename}

create policy "source_files_storage_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'source-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "source_files_storage_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'source-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "source_files_storage_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'source-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'source-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "source_files_storage_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'source-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);