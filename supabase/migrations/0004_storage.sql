-- ===========================================================================
-- LearnHub · 0004_storage.sql
-- Supabase Storage bucket for course cover images.
--
-- Objects are stored under `{auth.uid()}/{filename}` so the storage policies
-- can enforce per-user ownership. Reads are public (cover art is not secret),
-- writes are restricted to the owner's folder.
--
-- The whole migration is guarded: on a plain PostgreSQL instance (e.g. the
-- local PGlite dev database) there is no `storage` schema and it is skipped.
-- ===========================================================================
do $$
begin
  if not exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    raise notice 'storage schema not present — skipping Storage setup (local dev database).';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('course-covers', 'course-covers', true, 5242880,
          array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'])
  on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

  execute $policy$
    create policy "course_covers_public_read" on storage.objects
      for select to public
      using (bucket_id = 'course-covers')
  $policy$;

  execute $policy$
    create policy "course_covers_owner_insert" on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'course-covers'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
  $policy$;

  execute $policy$
    create policy "course_covers_owner_update" on storage.objects
      for update to authenticated
      using (bucket_id = 'course-covers' and (storage.foldername(name))[1] = auth.uid()::text)
      with check (bucket_id = 'course-covers' and (storage.foldername(name))[1] = auth.uid()::text)
  $policy$;

  execute $policy$
    create policy "course_covers_owner_delete" on storage.objects
      for delete to authenticated
      using (bucket_id = 'course-covers' and (storage.foldername(name))[1] = auth.uid()::text)
  $policy$;
exception
  when duplicate_object then
    raise notice 'storage policies already exist — skipping.';
end;
$$;
