create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  type text,
  make text,
  model text,
  year integer check (year is null or year between 1886 and 2200),
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  archived_at timestamptz,
  deletion_pending_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create index vehicles_owner_created_idx on public.vehicles (owner_id, created_at, id);
create index vehicles_owner_active_idx on public.vehicles (owner_id, created_at, id)
  where archived_at is null and deletion_pending_at is null;

create table public.records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null,
  kind text not null check (kind in ('maintenance', 'fuel', 'expense', 'document')),
  event_date date not null default current_date,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  amount_minor integer check (amount_minor is null or amount_minor >= 0),
  fuel_litres numeric(10, 2) check (fuel_litres is null or fuel_litres >= 0),
  created_at timestamptz not null default now(),
  constraint records_vehicle_owner_fk foreign key (vehicle_id, owner_id)
    references public.vehicles(id, owner_id) on delete cascade,
  constraint records_fuel_needs_quantity_or_cost check (
    kind <> 'fuel' or fuel_litres is not null or amount_minor is not null
  ),
  constraint records_expense_needs_cost check (kind <> 'expense' or amount_minor is not null)
);

create index records_timeline_idx on public.records (owner_id, vehicle_id, event_date desc, id desc);
create index records_dashboard_idx on public.records (owner_id, created_at desc, id desc);
create index records_expenses_idx on public.records (owner_id, vehicle_id, event_date desc, id desc)
  where amount_minor is not null;

alter table public.vehicles enable row level security;
alter table public.records enable row level security;

create policy "Verified owners read their vehicles"
  on public.vehicles for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Verified owners create their vehicles"
  on public.vehicles for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Verified owners update their vehicles"
  on public.vehicles for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Verified owners read records for their vehicles"
  on public.records for select to authenticated
  using (
    (select auth.uid()) = owner_id
   
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  );

create policy "Verified owners create records for active vehicles"
  on public.records for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
   
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id
        and v.owner_id = (select auth.uid())
        and v.archived_at is null
        and v.deletion_pending_at is null
    )
  );

create policy "Verified owners update records for their vehicles"
  on public.records for update to authenticated
  using (
    (select auth.uid()) = owner_id
   
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = owner_id
   
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  );

create policy "Verified owners delete records for their vehicles"
  on public.records for delete to authenticated
  using (
    (select auth.uid()) = owner_id
   
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.owner_id = (select auth.uid())
    )
  );

grant select, insert, update on public.vehicles to authenticated;
grant select, insert, update, delete on public.records to authenticated;

create policy "Verified owners delete archived vehicles"
  on public.vehicles for delete to authenticated
  using ((select auth.uid()) = owner_id and archived_at is not null);

grant delete on public.vehicles to authenticated;