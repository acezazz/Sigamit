-- Phase 1: User preferences, extended vehicle specs, odometer readings,
-- and SQL aggregation RPCs for Dashboard and Garage.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  currency_code text not null default 'PHP' check (char_length(btrim(currency_code)) between 3 and 8),
  distance_unit text not null default 'km' check (distance_unit in ('km', 'mi')),
  volume_unit text not null default 'L' check (volume_unit in ('L', 'gal')),
  timezone text not null default 'Asia/Manila' check (char_length(btrim(timezone)) between 1 and 64),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "Verified owners read their preferences" on public.user_preferences;
create policy "Verified owners read their preferences"
  on public.user_preferences for select to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

drop policy if exists "Verified owners create their preferences" on public.user_preferences;
create policy "Verified owners create their preferences"
  on public.user_preferences for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

drop policy if exists "Verified owners update their preferences" on public.user_preferences;
create policy "Verified owners update their preferences"
  on public.user_preferences for update to authenticated
  using (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  )
  with check (
    user_id = (select auth.uid())
    and (select public.current_user_email_verified())
  );

grant select, insert, update on public.user_preferences to authenticated;

-- Additive vehicle specification columns
alter table public.vehicles
  add column if not exists plate_number text check (plate_number is null or char_length(btrim(plate_number)) <= 32),
  add column if not exists vin text check (vin is null or char_length(btrim(vin)) <= 32),
  add column if not exists fuel_type text check (fuel_type is null or char_length(btrim(fuel_type)) <= 32),
  add column if not exists color text check (color is null or char_length(btrim(color)) <= 40),
  add column if not exists acquired_at date;

-- Odometer readings history
create table if not exists public.odometer_readings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  record_id uuid unique references public.records(id) on delete cascade,
  reading_km integer not null check (reading_km >= 0),
  recorded_at date not null default current_date,
  source text not null default 'record' check (source in ('record', 'manual')),
  created_at timestamptz not null default now(),
  constraint odometer_readings_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade
);

create index if not exists odometer_readings_vehicle_idx
  on public.odometer_readings (owner_id, vehicle_id, recorded_at desc, reading_km desc);

alter table public.odometer_readings enable row level security;

drop policy if exists "Verified owners read their odometer readings" on public.odometer_readings;
create policy "Verified owners read their odometer readings"
  on public.odometer_readings for select to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Verified owners create odometer readings for active vehicles" on public.odometer_readings;
create policy "Verified owners create odometer readings for active vehicles"
  on public.odometer_readings for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners update odometer readings for active vehicles" on public.odometer_readings;
create policy "Verified owners update odometer readings for active vehicles"
  on public.odometer_readings for update to authenticated
  using (
    owner_id = (select auth.uid())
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
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

drop policy if exists "Verified owners delete odometer readings for active vehicles" on public.odometer_readings;
create policy "Verified owners delete odometer readings for active vehicles"
  on public.odometer_readings for delete to authenticated
  using (
    owner_id = (select auth.uid())
    and (select public.current_user_email_verified())
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

grant select, insert, update, delete on public.odometer_readings to authenticated;

-- Backfill odometer readings from existing records
insert into public.odometer_readings (owner_id, vehicle_id, record_id, reading_km, recorded_at, source, created_at)
select r.owner_id, r.vehicle_id, r.id, r.odometer_km, r.event_date, 'record', r.created_at
from public.records r
where r.odometer_km is not null
on conflict (record_id) do nothing;

-- SQL aggregation RPC for Garage and Archived vehicle summary strips
create or replace function public.get_garage_vehicle_stats()
returns table (
  vehicle_id uuid,
  record_count bigint,
  latest_event_date date,
  total_spend_minor bigint
)
language sql
stable
set search_path = ''
as $$
  select
    r.vehicle_id,
    count(*)::bigint as record_count,
    max(r.event_date) as latest_event_date,
    coalesce(sum(r.amount_minor) filter (where r.amount_minor is not null and r.amount_minor > 0), 0)::bigint as total_spend_minor
  from public.records r
  where r.owner_id = (select auth.uid())
  group by r.vehicle_id;
$$;

revoke all on function public.get_garage_vehicle_stats() from public, anon;
grant execute on function public.get_garage_vehicle_stats() to authenticated;

-- SQL aggregation RPC for Dashboard vehicle telemetry (removes 250-record cap)
create or replace function public.get_vehicle_telemetry_summary(
  p_vehicle_id uuid,
  p_reference_date date default current_date
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_cutoff date := (p_reference_date - interval '30 days')::date;
  v_month_start date := date_trunc('month', p_reference_date)::date;
  v_six_month_start date := (date_trunc('month', p_reference_date) - interval '5 months')::date;
  v_totals record;
  v_months jsonb;
  v_last_maint jsonb;
  v_last_fuel jsonb;
begin
  select
    count(*)::bigint as total_records,
    coalesce(sum(r.amount_minor) filter (where r.amount_minor is not null and r.amount_minor >= 0), 0)::bigint as total_spend_minor,
    coalesce(sum(r.amount_minor) filter (where r.kind = 'maintenance' and r.amount_minor is not null and r.amount_minor >= 0), 0)::bigint as maintenance_minor,
    coalesce(sum(r.amount_minor) filter (where r.kind = 'fuel' and r.amount_minor is not null and r.amount_minor >= 0), 0)::bigint as fuel_minor,
    coalesce(sum(r.amount_minor) filter (where r.kind = 'expense' and r.amount_minor is not null and r.amount_minor >= 0), 0)::bigint as expense_minor,
    coalesce(sum(r.amount_minor) filter (where r.event_date >= v_cutoff and r.amount_minor is not null and r.amount_minor >= 0), 0)::bigint as thirty_day_spend_minor,
    count(*) filter (where r.event_date >= v_cutoff and r.amount_minor is not null and r.amount_minor >= 0)::bigint as thirty_day_cost_count,
    count(*) filter (where r.kind = 'document')::bigint as document_count
  into v_totals
  from public.records r
  where r.owner_id = (select auth.uid())
    and r.vehicle_id = p_vehicle_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'monthKey', to_char(m.month_date, 'YYYY-MM'),
      'amountMinor', coalesce(s.amount_minor, 0)
    )
    order by m.month_date
  ), '[]'::jsonb)
  into v_months
  from generate_series(v_six_month_start, v_month_start, interval '1 month') as m(month_date)
  left join (
    select
      date_trunc('month', r.event_date)::date as month_date,
      sum(r.amount_minor)::bigint as amount_minor
    from public.records r
    where r.owner_id = (select auth.uid())
      and r.vehicle_id = p_vehicle_id
      and r.event_date >= v_six_month_start
      and r.event_date < (v_month_start + interval '1 month')::date
      and r.amount_minor is not null
      and r.amount_minor >= 0
    group by 1
  ) s on s.month_date = m.month_date::date;

  select jsonb_build_object(
    'kind', r.kind,
    'event_date', to_char(r.event_date, 'YYYY-MM-DD'),
    'title', r.title,
    'amount_minor', r.amount_minor,
    'fuel_litres', r.fuel_litres,
    'odometer_km', r.odometer_km
  )
  into v_last_maint
  from public.records r
  where r.owner_id = (select auth.uid())
    and r.vehicle_id = p_vehicle_id
    and r.kind = 'maintenance'
  order by r.event_date desc, r.id desc
  limit 1;

  select jsonb_build_object(
    'kind', r.kind,
    'event_date', to_char(r.event_date, 'YYYY-MM-DD'),
    'title', r.title,
    'amount_minor', r.amount_minor,
    'fuel_litres', r.fuel_litres,
    'odometer_km', r.odometer_km
  )
  into v_last_fuel
  from public.records r
  where r.owner_id = (select auth.uid())
    and r.vehicle_id = p_vehicle_id
    and r.kind = 'fuel'
  order by r.event_date desc, r.id desc
  limit 1;

  return jsonb_build_object(
    'totalRecords', coalesce(v_totals.total_records, 0),
    'totalSpendMinor', coalesce(v_totals.total_spend_minor, 0),
    'maintenanceMinor', coalesce(v_totals.maintenance_minor, 0),
    'fuelMinor', coalesce(v_totals.fuel_minor, 0),
    'expenseMinor', coalesce(v_totals.expense_minor, 0),
    'thirtyDaySpendMinor', coalesce(v_totals.thirty_day_spend_minor, 0),
    'thirtyDayCostCount', coalesce(v_totals.thirty_day_cost_count, 0),
    'documentCount', coalesce(v_totals.document_count, 0),
    'months', v_months,
    'lastMaintenance', v_last_maint,
    'lastFuel', v_last_fuel
  );
end;
$$;

revoke all on function public.get_vehicle_telemetry_summary(uuid, date) from public, anon;
grant execute on function public.get_vehicle_telemetry_summary(uuid, date) to authenticated;
