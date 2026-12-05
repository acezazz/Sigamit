-- Enforce verified email and active-vehicle mutation locks in RLS,
-- verify Storage object presence before marking attachments ready,
-- and add indexes for per-vehicle recent activity and owner attachment lookups.

create or replace function public.current_user_email_verified()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function public.current_user_email_verified() from public, anon;
grant execute on function public.current_user_email_verified() to authenticated;

-- Vehicles RLS
drop policy if exists "Verified owners read their vehicles" on public.vehicles;
create policy "Verified owners read their vehicles"
  on public.vehicles for select to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
  );

drop policy if exists "Verified owners create their vehicles" on public.vehicles;
create policy "Verified owners create their vehicles"
  on public.vehicles for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
  );

drop policy if exists "Verified owners update their vehicles" on public.vehicles;
create policy "Verified owners update their vehicles"
  on public.vehicles for update to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and deletion_pending_at is null
  )
  with check (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and (deletion_pending_at is null or archived_at is not null)
  );

drop policy if exists "Verified owners delete archived vehicles" on public.vehicles;
create policy "Verified owners delete archived vehicles"
  on public.vehicles for delete to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and archived_at is not null
  );

-- Records RLS
drop policy if exists "Verified owners read records for their vehicles" on public.records;
create policy "Verified owners read records for their vehicles"
  on public.records for select to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Verified owners create records for active vehicles" on public.records;
create policy "Verified owners create records for active vehicles"
  on public.records for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners update records for their vehicles" on public.records;
create policy "Verified owners update records for their vehicles"
  on public.records for update to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  )
  with check (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners delete records for their vehicles" on public.records;
create policy "Verified owners delete records for their vehicles"
  on public.records for delete to authenticated
  using (
    (select auth.uid()) = owner_id
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

-- Document attachments RLS
drop policy if exists "Verified owners read their document attachment metadata" on public.document_attachments;
create policy "Verified owners read their document attachment metadata"
  on public.document_attachments for select to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.records r
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
    )
  );

drop policy if exists "Verified owners create attachment metadata for their documents" on public.document_attachments;
create policy "Verified owners create attachment metadata for their documents"
  on public.document_attachments for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and upload_state = 'pending'
    and exists (
      select 1 from public.records r
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners delete their attachment metadata" on public.document_attachments;
create policy "Verified owners delete their attachment metadata"
  on public.document_attachments for delete to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

-- Storage RLS
drop policy if exists "Verified owners read their private vehicle documents" on storage.objects;
create policy "Verified owners read their private vehicle documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'ready'
    )
  );

drop policy if exists "Verified owners upload to their document key" on storage.objects;
create policy "Verified owners upload to their document key"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vehicle-documents'
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.document_attachments a
      join public.records r on r.id = a.record_id and r.owner_id = a.owner_id
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where a.object_key = name and a.owner_id = (select auth.uid())
        and a.upload_state = 'pending' and r.kind = 'document'
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners replace their incomplete document upload" on storage.objects;
create policy "Verified owners replace their incomplete document upload"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'pending'
    )
  )
  with check (
    bucket_id = 'vehicle-documents'
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'pending'
    )
  );

drop policy if exists "Verified owners delete their private vehicle document" on storage.objects;
create policy "Verified owners delete their private vehicle document"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid())
    )
  );

-- Verify Storage object presence before transitioning attachment to ready
drop function if exists public.mark_document_attachment_ready(uuid);
create function public.mark_document_attachment_ready(attachment_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.document_attachments a
  set upload_state = 'ready'
  where a.id = attachment_id
    and a.owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and a.upload_state = 'pending'
    and exists (
      select 1 from public.records r
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where r.id = a.record_id
        and r.owner_id = (select auth.uid())
        and r.kind = 'document'
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
    and exists (
      select 1 from storage.objects o
      where o.bucket_id = 'vehicle-documents'
        and o.name = a.object_key
    );

  return found;
end;
$$;

revoke all on function public.mark_document_attachment_ready(uuid) from public, anon;
grant execute on function public.mark_document_attachment_ready(uuid) to authenticated;

-- Indexes for per-vehicle recent records & owner attachment lookups
create index if not exists records_vehicle_recent_idx
  on public.records (owner_id, vehicle_id, created_at desc, id desc);

create index if not exists document_attachments_owner_idx
  on public.document_attachments (owner_id);
