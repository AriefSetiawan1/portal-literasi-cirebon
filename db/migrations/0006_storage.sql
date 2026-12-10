-- 0006_storage.sql — bucket lampiran berita acara (batas 2 MB per file)
-- Dilewati otomatis kalau schema storage tidak ada (mis. Postgres polos untuk uji lokal).

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('berita-acara', 'berita-acara', true, 2097152,
            array['image/jpeg','image/png','image/webp','application/pdf'])
    on conflict (id) do update
      set file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types,
          public = excluded.public;

    execute 'drop policy if exists "ba_baca" on storage.objects';
    execute $p$
      create policy "ba_baca" on storage.objects for select
        using (bucket_id = 'berita-acara')
    $p$;

    execute 'drop policy if exists "ba_unggah" on storage.objects';
    execute $p$
      create policy "ba_unggah" on storage.objects for insert to authenticated
        with check (bucket_id = 'berita-acara')
    $p$;

    execute 'drop policy if exists "ba_hapus" on storage.objects';
    execute $p$
      create policy "ba_hapus" on storage.objects for delete to authenticated
        using (bucket_id = 'berita-acara')
    $p$;
  end if;
end $$;
