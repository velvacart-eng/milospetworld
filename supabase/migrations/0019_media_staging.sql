-- 0019: SPEC-04 §18 media staging
-- Forward-only. The public buckets (product-media, editorial-media) are
-- PUBLICATION TARGETS: they may only contain assets whose product_media /
-- editorial records are approval_status='approved' and whose product passes
-- the publication gates (enforced by the public_product_media view).
--
-- Unapproved uploads MUST go to the private staging buckets below. The
-- approval workflow copies cleared assets into the public buckets — that
-- copy step is the controlled publication boundary. Until the admin media
-- UI lands, staff must follow this convention manually.
--
-- Guarded: skipped automatically where the storage schema is absent
-- (e.g. local PGlite test harness).

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      ('product-media-staging', 'product-media-staging', false, 10485760,
       array['image/webp','image/png','image/jpeg','image/avif']),
      ('editorial-media-staging', 'editorial-media-staging', false, 10485760,
       array['image/webp','image/png','image/jpeg','image/avif'])
    on conflict (id) do nothing;

    execute $pol$
      -- Staging buckets: NO public access. Staff with media.manage only.
      create policy "product-media-staging: staff read" on storage.objects
        for select to authenticated
        using (bucket_id = 'product-media-staging' and public.has_permission('media.manage'));
      create policy "product-media-staging: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'product-media-staging' and public.has_permission('media.manage'));
      create policy "product-media-staging: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'product-media-staging' and public.has_permission('media.manage'));
      create policy "product-media-staging: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'product-media-staging' and public.has_permission('media.manage'));

      create policy "editorial-media-staging: staff read" on storage.objects
        for select to authenticated
        using (bucket_id = 'editorial-media-staging' and public.has_permission('media.manage'));
      create policy "editorial-media-staging: staff write" on storage.objects
        for insert to authenticated
        with check (bucket_id = 'editorial-media-staging' and public.has_permission('media.manage'));
      create policy "editorial-media-staging: staff update" on storage.objects
        for update to authenticated
        using (bucket_id = 'editorial-media-staging' and public.has_permission('media.manage'));
      create policy "editorial-media-staging: staff delete" on storage.objects
        for delete to authenticated
        using (bucket_id = 'editorial-media-staging' and public.has_permission('media.manage'));
    $pol$;
  end if;
end $$;
