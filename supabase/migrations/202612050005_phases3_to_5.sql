-- Phases 3-5: Maintenance schedules, service templates, document metadata,
-- reminders, notification preferences, ownership events, passport shares,
-- and AI assistant consent preference.

-- Phase 5 consent flag on user_preferences
alter table public.user_preferences
  add column if not exists ai_assistant_enabled boolean not null default false;

-- Phase 3: Service templates (system presets + owner custom)
create table if not exists public.service_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  vehicle_type text,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  default_interval_km integer check (default_interval_km is null or default_interval_km > 0),
  default_interval_months integer check (default_interval_months is null or default_interval_months > 0),
  created_at timestamptz not null default now(),
  constraint service_templates_interval_required check (
    default_interval_km is not null or default_interval_months is not null
  )
);

alter table public.service_templates enable row level security;

drop policy if exists "Verified users read system or own service templates" on public.service_templates;
create policy "Verified users read system or own service templates"
  on public.service_templates for select to authenticated
  using (
    (select public.current_user_email_verified())
    and (owner_id is null or owner_id = (select auth.uid()))
  );

drop policy if exists "Verified owners manage own service templates" on public.service_templates;
create policy "Verified owners manage own service templates"
  on public.service_templates for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update, delete on public.service_templates to authenticated;

-- Seed common system presets idempotently
insert into public.service_templates (id, owner_id, vehicle_type, title, default_interval_km, default_interval_months)
values
  ('00000000-0000-4000-8000-000000000101', null, 'Car', 'Engine oil & filter change', 5000, 6),
  ('00000000-0000-4000-8000-000000000102', null, 'Car', 'Tire rotation & pressure check', 10000, 6),
  ('00000000-0000-4000-8000-000000000103', null, 'Car', 'Brake pad & fluid inspection', 20000, 12),
  ('00000000-0000-4000-8000-000000000104', null, 'Motorcycle', 'Engine oil & strainer service', 2000, 3),
  ('00000000-0000-4000-8000-000000000105', null, 'Motorcycle', 'CVT / chain clean & tension', 3000, 3)
on conflict (id) do nothing;

-- Phase 3: Maintenance schedules per vehicle
create table if not exists public.maintenance_schedules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  template_id uuid references public.service_templates(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  interval_km integer check (interval_km is null or interval_km > 0),
  interval_months integer check (interval_months is null or interval_months > 0),
  last_completed_date date,
  last_completed_km integer check (last_completed_km is null or last_completed_km >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint maintenance_schedules_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade,
  constraint maintenance_schedules_interval_required check (
    interval_km is not null or interval_months is not null
  )
);

create index if not exists maintenance_schedules_owner_vehicle_idx
  on public.maintenance_schedules (owner_id, vehicle_id, is_active);

alter table public.maintenance_schedules enable row level security;

drop policy if exists "Verified owners read their maintenance schedules" on public.maintenance_schedules;
create policy "Verified owners read their maintenance schedules"
  on public.maintenance_schedules for select to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

drop policy if exists "Verified owners write schedules for active vehicles" on public.maintenance_schedules;
create policy "Verified owners write schedules for active vehicles"
  on public.maintenance_schedules for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
        and v.archived_at is null and v.deletion_pending_at is null
    )
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

grant select, insert, update, delete on public.maintenance_schedules to authenticated;

-- Phase 3: Document metadata (categorization & expiration)
create table if not exists public.document_metadata (
  record_id uuid primary key references public.records(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  doc_category text not null default 'other' check (doc_category in ('registration', 'insurance', 'warranty', 'receipt', 'other')),
  issuer text check (issuer is null or char_length(btrim(issuer)) <= 120),
  reference_number text check (reference_number is null or char_length(btrim(reference_number)) <= 80),
  issued_at date,
  expires_at date,
  created_at timestamptz not null default now()
);

create index if not exists document_metadata_expiry_idx
  on public.document_metadata (owner_id, expires_at)
  where expires_at is not null;

alter table public.document_metadata enable row level security;

drop policy if exists "Verified owners manage their document metadata" on public.document_metadata;
create policy "Verified owners manage their document metadata"
  on public.document_metadata for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.records r
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
    )
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.records r
      join public.vehicles v on v.id = r.vehicle_id and v.owner_id = r.owner_id
      where r.id = record_id and r.owner_id = (select auth.uid()) and r.kind = 'document'
        and v.archived_at is null and v.deletion_pending_at is null
    )
  );

grant select, insert, update, delete on public.document_metadata to authenticated;

-- Phase 3: Reminders & Notification Preferences
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  source_type text not null check (source_type in ('schedule', 'document', 'manual')),
  source_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  due_date date,
  due_odometer_km integer check (due_odometer_km is null or due_odometer_km >= 0),
  status text not null default 'active' check (status in ('active', 'snoozed', 'completed', 'dismissed')),
  created_at timestamptz not null default now(),
  constraint reminders_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade
);

create index if not exists reminders_owner_status_idx
  on public.reminders (owner_id, status, due_date);

alter table public.reminders enable row level security;

drop policy if exists "Verified owners manage their reminders" on public.reminders;
create policy "Verified owners manage their reminders"
  on public.reminders for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update, delete on public.reminders to authenticated;

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_enabled boolean not null default false,
  lead_days integer not null default 14 check (lead_days between 1 and 90),
  lead_km integer not null default 500 check (lead_km between 50 and 5000),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

drop policy if exists "Verified owners manage their notification preferences" on public.notification_preferences;
create policy "Verified owners manage their notification preferences"
  on public.notification_preferences for all to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update on public.notification_preferences to authenticated;

-- Phase 4: Ownership Events & Digital Vehicle Passport Shares
create table if not exists public.ownership_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  event_type text not null check (event_type in ('acquired', 'transferred', 'disposed')),
  event_date date not null,
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  amount_minor integer check (amount_minor is null or amount_minor >= 0),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  constraint ownership_events_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade
);

create index if not exists ownership_events_vehicle_idx
  on public.ownership_events (owner_id, vehicle_id, event_date desc);

alter table public.ownership_events enable row level security;

drop policy if exists "Verified owners manage their ownership events" on public.ownership_events;
create policy "Verified owners manage their ownership events"
  on public.ownership_events for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update, delete on public.ownership_events to authenticated;

create table if not exists public.passport_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  token_hash text not null unique,
  label text check (label is null or char_length(btrim(label)) <= 80),
  include_financials boolean not null default false,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint passport_shares_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade
);

create index if not exists passport_shares_vehicle_idx
  on public.passport_shares (owner_id, vehicle_id, created_at desc);

alter table public.passport_shares enable row level security;

drop policy if exists "Verified owners manage their passport shares" on public.passport_shares;
create policy "Verified owners manage their passport shares"
  on public.passport_shares for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update, delete on public.passport_shares to authenticated;

-- Public read-only RPC for verified passport share tokens (never exposes private files or PII)
create or replace function public.get_public_passport_by_token(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_share record;
  v_vehicle jsonb;
  v_records jsonb;
  v_events jsonb;
begin
  select s.vehicle_id, s.owner_id, s.include_financials, s.label, s.expires_at
  into v_share
  from public.passport_shares s
  where s.token_hash = p_token_hash
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now())
  limit 1;

  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'name', v.name,
    'type', v.type,
    'make', v.make,
    'model', v.model,
    'year', v.year,
    'odometer_km', v.odometer_km,
    'fuel_type', v.fuel_type,
    'color', v.color
  )
  into v_vehicle
  from public.vehicles v
  where v.id = v_share.vehicle_id
    and v.owner_id = v_share.owner_id
    and v.deletion_pending_at is null;

  if v_vehicle is null then
    return null;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'kind', r.kind,
      'event_date', to_char(r.event_date, 'YYYY-MM-DD'),
      'title', r.title,
      'odometer_km', r.odometer_km,
      'amount_minor', case when v_share.include_financials then r.amount_minor else null end
    )
    order by r.event_date desc, r.id desc
  ), '[]'::jsonb)
  into v_records
  from public.records r
  where r.vehicle_id = v_share.vehicle_id
    and r.owner_id = v_share.owner_id
    and r.kind in ('maintenance', 'fuel', 'expense');

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'event_type', e.event_type,
      'event_date', to_char(e.event_date, 'YYYY-MM-DD'),
      'odometer_km', e.odometer_km
    )
    order by e.event_date desc
  ), '[]'::jsonb)
  into v_events
  from public.ownership_events e
  where e.vehicle_id = v_share.vehicle_id
    and e.owner_id = v_share.owner_id;

  return jsonb_build_object(
    'label', v_share.label,
    'includeFinancials', v_share.include_financials,
    'vehicle', v_vehicle,
    'records', v_records,
    'ownershipEvents', v_events
  );
end;
$$;

revoke all on function public.get_public_passport_by_token(text) from public;
grant execute on function public.get_public_passport_by_token(text) to anon, authenticated;
