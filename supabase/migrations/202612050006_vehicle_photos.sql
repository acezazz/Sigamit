-- Vehicle photos: private Storage bucket, RLS policies, and vehicles.photo_key / stock_photo_url columns.

alter table public.vehicles
  add column if not exists photo_key text,
  add column if not exists stock_photo_url text check (
    stock_photo_url is null or char_length(stock_photo_url) <= 500
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos', 'vehicle-photos', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Verified owners read their vehicle photos" on storage.objects;
create policy "Verified owners read their vehicle photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (select public.current_user_email_verified())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verified owners upload their vehicle photos" on storage.objects;
create policy "Verified owners upload their vehicle photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vehicle-photos'
    and (select public.current_user_email_verified())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verified owners update their vehicle photos" on storage.objects;
create policy "Verified owners update their vehicle photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (select public.current_user_email_verified())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'vehicle-photos'
    and (select public.current_user_email_verified())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Verified owners delete their vehicle photos" on storage.objects;
create policy "Verified owners delete their vehicle photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (select public.current_user_email_verified())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
