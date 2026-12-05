create table public.document_attachments (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null unique references public.records(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  object_key text not null unique,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  byte_count integer not null check (byte_count between 1 and 5242880),
  upload_state text not null default 'pending' check (upload_state in ('pending', 'ready')),
  created_at timestamptz not null default now()
);

alter table public.document_attachments enable row level security;

create policy "Verified owners read their document attachment metadata"
  on public.document_attachments for select to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.records r
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
    )
  );

create policy "Verified owners create attachment metadata for their documents"
  on public.document_attachments for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and upload_state = 'pending'
    and exists (
      select 1 from public.records r
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

grant select, insert, delete on public.document_attachments to authenticated;

create function public.mark_document_attachment_ready(attachment_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.document_attachments a set upload_state = 'ready'
  where a.id = attachment_id
    and a.owner_id = (select auth.uid())
    and a.upload_state = 'pending'
    and exists (
      select 1 from public.records r
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where r.id = a.record_id and r.owner_id = (select auth.uid())
        and r.kind = 'document' and v.archived_at is null and v.deletion_pending_at is null
    );
$$;

revoke all on function public.mark_document_attachment_ready(uuid) from public, anon;
grant execute on function public.mark_document_attachment_ready(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-documents', 'vehicle-documents', false, 5242880,
  array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

create policy "Verified owners read their private vehicle documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'ready'
    )
  );

create policy "Verified owners upload to their document key"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vehicle-documents'
    and exists (
      select 1 from public.document_attachments a
      join public.records r on r.id = a.record_id and r.owner_id = a.owner_id
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where a.object_key = name and a.owner_id = (select auth.uid())
        and a.upload_state = 'pending' and r.kind = 'document'
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

create policy "Verified owners replace their incomplete document upload"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'pending'
    )
  )
  with check (
    bucket_id = 'vehicle-documents'
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid()) and a.upload_state = 'pending'
    )
  );


create policy "Verified owners delete their attachment metadata"
  on public.document_attachments for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "Verified owners delete their private vehicle document"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vehicle-documents'
    and exists (
      select 1 from public.document_attachments a
      where a.object_key = name and a.owner_id = (select auth.uid())
    )
  );
