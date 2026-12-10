-- ============================================================================
-- ResQFlow AI - Combined Supabase Setup SQL (Run Once in Supabase SQL Editor)
-- ============================================================================

-- ResQFlow AI Initial Schema Migration
-- Safe to run in Supabase SQL Editor or via `supabase db push`

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$ begin
  create type public.user_role as enum (
    'citizen',
    'volunteer',
    'centre_manager',
    'dispatcher',
    'admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.disaster_type as enum (
    'flood',
    'cyclone',
    'earthquake',
    'landslide',
    'heatwave',
    'fire',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.severity_level as enum (
    'low',
    'moderate',
    'high',
    'critical'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_category as enum (
    'food',
    'drinking_water',
    'medical_assistance',
    'medicines',
    'shelter',
    'hygiene_supplies',
    'childcare_essentials',
    'elderly_assistance',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.delivery_lifecycle_status as enum (
    'submitted',
    'verified',
    'prioritized',
    'supplies_reserved',
    'dispatch_approved',
    'vehicle_assigned',
    'dispatched',
    'in_transit',
    'delivered',
    'delivery_confirmed',
    'delayed',
    'cancelled',
    'failed',
    'replanning',
    'awaiting_verification'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.centre_type as enum (
    'warehouse',
    'distribution_centre',
    'shelter',
    'medical_centre',
    'community_relief_point'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.inventory_category as enum (
    'food',
    'water',
    'medicines',
    'hygiene_kits',
    'blankets',
    'shelter_materials',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_type as enum (
    'ambulance',
    'relief_truck',
    'van',
    'boat',
    'drone',
    'motorcycle',
    'utility_4x4'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role public.user_role not null default 'citizen',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'te', 'hi')),
  accessibility_preferences jsonb not null default '{"highContrast": false, "textScale": 1, "reducedMotion": false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.disasters (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  disaster_type public.disaster_type not null,
  severity public.severity_level not null default 'moderate',
  status text not null default 'active' check (status in ('monitoring', 'active', 'contained', 'resolved')),
  region text not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_km numeric not null default 25,
  description text,
  source_attribution text not null default 'Dispatcher / Official Incident Feed',
  is_simulated boolean not null default false,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.relief_centres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  centre_type public.centre_type not null,
  operational_status text not null default 'operational' check (operational_status in ('operational', 'limited', 'overloaded', 'offline')),
  address text not null,
  region text not null,
  latitude double precision not null,
  longitude double precision not null,
  supply_capacity int not null default 1000 check (supply_capacity >= 0),
  shelter_capacity int not null default 0 check (shelter_capacity >= 0),
  current_occupancy int not null default 0 check (current_occupancy >= 0),
  manager_id uuid references public.profiles(id) on delete set null,
  contact_phone text,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.emergency_requests (
  id uuid primary key default gen_random_uuid(),
  tracking_code text unique not null,
  disaster_id uuid references public.disasters(id) on delete set null,
  citizen_id uuid references public.profiles(id) on delete set null,
  category public.request_category not null,
  status public.delivery_lifecycle_status not null default 'submitted',
  urgency_score numeric not null default 50 check (urgency_score >= 0 and urgency_score <= 100),
  priority_level text not null default 'medium' check (priority_level in ('low', 'medium', 'high', 'critical')),
  priority_explanation jsonb not null default '{}'::jsonb,
  affected_people int not null default 1 check (affected_people >= 1),
  vulnerability_flags text[] not null default '{}',
  assistance_details text not null,
  quantity_requested int not null default 1 check (quantity_requested >= 1),
  unit text not null default 'kits',
  latitude double precision,
  longitude double precision,
  address_or_landmark text not null,
  location_source text not null default 'manual' check (location_source in ('gps', 'map_pin', 'manual')),
  contact_method text not null default 'phone',
  contact_value text not null,
  safe_contact_instructions text,
  accessibility_needs text,
  supporting_image_url text,
  duplicate_of_id uuid references public.emergency_requests(id) on delete set null,
  no_longer_needed boolean not null default false,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.request_timeline (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.emergency_requests(id) on delete cascade,
  status public.delivery_lifecycle_status not null,
  note text,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references public.relief_centres(id) on delete cascade,
  item_name text not null,
  category public.inventory_category not null,
  quantity int not null check (quantity >= 0),
  reserved_quantity int not null default 0 check (reserved_quantity >= 0 and reserved_quantity <= quantity),
  unit text not null default 'units',
  reorder_threshold int not null default 20 check (reorder_threshold >= 0),
  storage_conditions text,
  expiry_date date,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  centre_id uuid not null references public.relief_centres(id) on delete cascade,
  transaction_type text not null check (transaction_type in (
    'stock_in', 'stock_out', 'reserve', 'release_reservation',
    'dispatch', 'receive', 'transfer_out', 'transfer_in', 'donation', 'reconciliation'
  )),
  quantity int not null check (quantity > 0),
  reference_request_id uuid references public.emergency_requests(id) on delete set null,
  reference_delivery_id uuid,
  performed_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  registration_number text unique not null,
  vehicle_type public.vehicle_type not null,
  capacity_kg int not null default 1000 check (capacity_kg > 0),
  capacity_units int not null default 100 check (capacity_units > 0),
  availability text not null default 'available' check (availability in ('available', 'assigned', 'in_transit', 'maintenance', 'offline')),
  maintenance_status text not null default 'healthy' check (maintenance_status in ('healthy', 'service_due', 'in_maintenance', 'out_of_service')),
  assigned_driver_id uuid references public.profiles(id) on delete set null,
  home_centre_id uuid references public.relief_centres(id) on delete set null,
  current_lat double precision,
  current_lng double precision,
  destination_lat double precision,
  destination_lng double precision,
  tracking_mode text not null default 'untracked' check (tracking_mode in ('live_gps', 'manual_checkin', 'simulated_demo', 'untracked')),
  last_location_at timestamptz,
  availability_schedule jsonb not null default '[]'::jsonb,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicle_telemetry (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  speed_kmh numeric,
  heading numeric,
  tracking_source text not null default 'driver_device' check (tracking_source in ('hardware_gps', 'driver_device', 'simulated_demo')),
  recorded_at timestamptz not null default now()
);

create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique not null references public.profiles(id) on delete cascade,
  skills text[] not null default '{}',
  availability_status text not null default 'available' check (availability_status in ('available', 'on_task', 'resting', 'unavailable')),
  service_area text not null,
  latitude double precision,
  longitude double precision,
  contact_preference text not null default 'in_app',
  training_status text not null default 'pending' check (training_status in ('pending', 'basic_certified', 'medical_certified', 'logistics_certified')),
  last_safety_checkin_at timestamptz,
  safety_status text not null default 'safe' check (safety_status in ('safe', 'needs_assistance', 'emergency', 'overdue')),
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.allocations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.emergency_requests(id) on delete cascade,
  centre_id uuid not null references public.relief_centres(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete cascade,
  quantity_allocated int not null check (quantity_allocated > 0),
  fairness_score numeric,
  priority_score numeric,
  rationale text not null,
  status text not null default 'recommended' check (status in ('recommended', 'approved', 'rejected', 'dispatched', 'completed', 'reallocated')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  delivery_code text unique not null,
  request_id uuid references public.emergency_requests(id) on delete set null,
  allocation_id uuid references public.allocations(id) on delete set null,
  origin_centre_id uuid references public.relief_centres(id) on delete set null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.profiles(id) on delete set null,
  status public.delivery_lifecycle_status not null default 'supplies_reserved',
  stops jsonb not null default '[]'::jsonb,
  route_geometry jsonb,
  distance_km numeric,
  eta_minutes int,
  estimated_arrival_at timestamptz,
  route_confidence text not null default 'unverified' check (route_confidence in ('verified', 'caution', 'unverified', 'high_risk')),
  route_source text not null default 'OSRM / Unverified Hazard Layer',
  known_hazards jsonb not null default '[]'::jsonb,
  high_risk_approved_by uuid references public.profiles(id) on delete set null,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  confirmed_at timestamptz,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_tasks (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.volunteers(id) on delete cascade,
  centre_id uuid references public.relief_centres(id) on delete set null,
  delivery_id uuid references public.deliveries(id) on delete set null,
  category text not null check (category in ('supply_packing', 'distribution', 'transport', 'communication', 'centre_management', 'community_support')),
  title text not null,
  description text,
  status text not null default 'assigned' check (status in ('assigned', 'accepted', 'in_progress', 'completed', 'declined', 'escalated')),
  route_verified boolean not null default false,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.risk_alerts (
  id uuid primary key default gen_random_uuid(),
  disaster_id uuid references public.disasters(id) on delete set null,
  alert_type text not null check (alert_type in ('weather', 'flood', 'road_closure', 'delivery_risk', 'centre_disruption', 'official_advisory')),
  severity public.severity_level not null default 'moderate',
  title text not null,
  description text not null,
  region text not null,
  latitude double precision,
  longitude double precision,
  radius_km numeric,
  source_attribution text not null,
  status text not null default 'active' check (status in ('active', 'acknowledged', 'escalated', 'resolved')),
  acknowledged_by uuid references public.profiles(id) on delete set null,
  acknowledged_at timestamptz,
  is_simulated boolean not null default false,
  issued_at timestamptz not null default now()
);

create table if not exists public.agent_executions (
  id uuid primary key default gen_random_uuid(),
  orchestration_run_id uuid not null,
  agent_name text not null check (agent_name in (
    'disaster_intelligence', 'emergency_prioritization', 'inventory',
    'supply_demand_matching', 'logistics', 'risk_assessment',
    'adaptive_replanning', 'communication', 'orchestrator'
  )),
  task_summary text not null,
  status text not null check (status in ('completed', 'awaiting_approval', 'failed')),
  input_summary jsonb not null default '{}'::jsonb,
  output_summary jsonb not null default '{}'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  confidence numeric check (confidence >= 0 and confidence <= 1),
  uncertainty_notes text,
  requires_human_approval boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  execution_ms int,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'system' check (category in ('request_update', 'dispatch', 'risk_alert', 'inventory', 'volunteer', 'system')),
  is_read boolean not null default false,
  related_entity_type text,
  related_entity_id uuid,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================
create index if not exists idx_emergency_requests_status on public.emergency_requests(status);
create index if not exists idx_emergency_requests_citizen on public.emergency_requests(citizen_id);
create index if not exists idx_emergency_requests_priority on public.emergency_requests(priority_level, urgency_score desc);
create index if not exists idx_inventory_items_centre on public.inventory_items(centre_id);
create index if not exists idx_deliveries_status on public.deliveries(status);
create index if not exists idx_risk_alerts_status on public.risk_alerts(status, severity);
create index if not exists idx_notifications_user_unread on public.notifications(user_id, is_read);
create index if not exists idx_agent_executions_run on public.agent_executions(orchestration_run_id, created_at);

-- ============================================================================
-- 4. UPDATED_AT TRIGGER & AUTH USER PROFILE TRIGGER
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
      'profiles', 'disasters', 'relief_centres', 'emergency_requests',
      'inventory_items', 'vehicles', 'volunteers', 'allocations',
      'deliveries', 'volunteer_tasks'
    ])
  loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%s_updated_at before update on public.%I for each row execute function public.set_updated_at();', tbl, tbl);
  end loop;
end $$;

-- Strictly assign 'citizen' on signup so users cannot self-assign privileged roles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'citizen'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 5. TRANSACTIONAL INVENTORY RESERVATION RPCs (Prevents negative / race conditions)
-- ============================================================================
create or replace function public.reserve_inventory_for_request(
  p_inventory_item_id uuid,
  p_request_id uuid,
  p_quantity int,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.inventory_items%rowtype;
  v_available int;
begin
  if p_quantity <= 0 then
    raise exception 'Reservation quantity must be greater than zero';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_inventory_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found';
  end if;

  v_available := v_item.quantity - v_item.reserved_quantity;
  if v_available < p_quantity then
    raise exception 'Insufficient available stock: requested %, available %', p_quantity, v_available;
  end if;

  update public.inventory_items
  set reserved_quantity = reserved_quantity + p_quantity
  where id = p_inventory_item_id;

  insert into public.inventory_transactions (
    item_id, centre_id, transaction_type, quantity, reference_request_id, performed_by, notes
  ) values (
    p_inventory_item_id, v_item.centre_id, 'reserve', p_quantity, p_request_id, p_actor_id,
    'Transactional stock reservation for emergency request'
  );

  return jsonb_build_object(
    'item_id', p_inventory_item_id,
    'reserved', p_quantity,
    'remaining_available', v_available - p_quantity
  );
end;
$$;

create or replace function public.dispatch_reserved_inventory(
  p_inventory_item_id uuid,
  p_request_id uuid,
  p_delivery_id uuid,
  p_quantity int,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.inventory_items%rowtype;
begin
  if p_quantity <= 0 then
    raise exception 'Dispatch quantity must be greater than zero';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_inventory_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found';
  end if;

  if v_item.reserved_quantity < p_quantity or v_item.quantity < p_quantity then
    raise exception 'Insufficient reserved stock for dispatch';
  end if;

  update public.inventory_items
  set
    quantity = quantity - p_quantity,
    reserved_quantity = reserved_quantity - p_quantity
  where id = p_inventory_item_id;

  insert into public.inventory_transactions (
    item_id, centre_id, transaction_type, quantity, reference_request_id, reference_delivery_id, performed_by, notes
  ) values (
    p_inventory_item_id, v_item.centre_id, 'dispatch', p_quantity, p_request_id, p_delivery_id, p_actor_id,
    'Dispatched reserved stock'
  );

  return jsonb_build_object(
    'item_id', p_inventory_item_id,
    'dispatched', p_quantity,
    'remaining_quantity', v_item.quantity - p_quantity
  );
end;
$$;


-- ResQFlow AI Row Level Security (RLS) Policies
-- Enforces strict least-privilege role-based access control at the database level.

-- ============================================================================
-- 1. ROLE HELPER FUNCTIONS (SECURITY DEFINER avoids recursive RLS evaluation)
-- ============================================================================
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_dispatcher_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.get_my_role() in ('dispatcher', 'admin'), false);
$$;

create or replace function public.is_responder()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.get_my_role() in ('centre_manager', 'dispatcher', 'admin'), false);
$$;

-- ============================================================================
-- 2. GRANT SCHEMA/TABLE ACCESS & ENABLE RLS ON ALL TABLES
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select on public.disasters, public.relief_centres, public.risk_alerts to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.profiles enable row level security;
alter table public.disasters enable row level security;
alter table public.relief_centres enable row level security;
alter table public.emergency_requests enable row level security;
alter table public.request_timeline enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_telemetry enable row level security;
alter table public.volunteers enable row level security;
alter table public.allocations enable row level security;
alter table public.deliveries enable row level security;
alter table public.volunteer_tasks enable row level security;
alter table public.risk_alerts enable row level security;
alter table public.agent_executions enable row level security;
alter table public.notifications enable row level security;

-- ============================================================================
-- 3. PROFILES (Users cannot escalate their own role)
-- ============================================================================
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  using (id = auth.uid() or public.is_dispatcher_or_admin());

drop policy if exists "Users update own non-role fields" on public.profiles;
create policy "Users update own non-role fields"
  on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Admins manage all profiles" on public.profiles;
create policy "Admins manage all profiles"
  on public.profiles for all
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- ============================================================================
-- 4. PUBLIC SITUATIONAL DATA (Disasters, Relief Centres, Active Risk Alerts)
-- ============================================================================
drop policy if exists "Public can view disasters" on public.disasters;
create policy "Public can view disasters"
  on public.disasters for select
  using (true);

drop policy if exists "Responders manage disasters" on public.disasters;
create policy "Responders manage disasters"
  on public.disasters for all
  using (public.is_dispatcher_or_admin())
  with check (public.is_dispatcher_or_admin());

drop policy if exists "Public can view relief centres" on public.relief_centres;
create policy "Public can view relief centres"
  on public.relief_centres for select
  using (true);

drop policy if exists "Centre managers and dispatchers manage centres" on public.relief_centres;
create policy "Centre managers and dispatchers manage centres"
  on public.relief_centres for all
  using (public.is_dispatcher_or_admin() or manager_id = auth.uid())
  with check (public.is_dispatcher_or_admin() or manager_id = auth.uid());

drop policy if exists "Public can view active risk alerts" on public.risk_alerts;
create policy "Public can view active risk alerts"
  on public.risk_alerts for select
  using (true);

drop policy if exists "Responders manage risk alerts" on public.risk_alerts;
create policy "Responders manage risk alerts"
  on public.risk_alerts for all
  using (public.is_responder())
  with check (public.is_responder());

-- ============================================================================
-- 5. EMERGENCY REQUESTS & TIMELINE
-- ============================================================================
drop policy if exists "Citizens read own requests; responders read all" on public.emergency_requests;
create policy "Citizens read own requests; responders read all"
  on public.emergency_requests for select
  using (citizen_id = auth.uid() or public.is_responder());

drop policy if exists "Authenticated or public request insert" on public.emergency_requests;
create policy "Authenticated or public request insert"
  on public.emergency_requests for insert
  with check (citizen_id is null or citizen_id = auth.uid());

drop policy if exists "Citizens update own open requests; responders update all" on public.emergency_requests;
create policy "Citizens update own open requests; responders update all"
  on public.emergency_requests for update
  using (citizen_id = auth.uid() or public.is_responder())
  with check (citizen_id = auth.uid() or public.is_responder());

drop policy if exists "Timeline visible to request owner or responders" on public.request_timeline;
create policy "Timeline visible to request owner or responders"
  on public.request_timeline for select
  using (
    public.is_responder()
    or exists (
      select 1 from public.emergency_requests r
      where r.id = request_id and r.citizen_id = auth.uid()
    )
  );

drop policy if exists "Responders insert timeline events" on public.request_timeline;
create policy "Responders insert timeline events"
  on public.request_timeline for insert
  with check (
    public.is_responder()
    or exists (
      select 1 from public.emergency_requests r
      where r.id = request_id and (r.citizen_id = auth.uid() or r.citizen_id is null)
    )
  );

-- ============================================================================
-- 6. INVENTORY & ALLOCATIONS (Restricted from citizens)
-- ============================================================================
drop policy if exists "Responders read inventory" on public.inventory_items;
create policy "Responders read inventory"
  on public.inventory_items for select
  using (public.is_responder());

drop policy if exists "Responders manage inventory" on public.inventory_items;
create policy "Responders manage inventory"
  on public.inventory_items for all
  using (public.is_responder())
  with check (public.is_responder());

drop policy if exists "Responders read inventory transactions" on public.inventory_transactions;
create policy "Responders read inventory transactions"
  on public.inventory_transactions for select
  using (public.is_responder());

drop policy if exists "Responders insert inventory transactions" on public.inventory_transactions;
create policy "Responders insert inventory transactions"
  on public.inventory_transactions for insert
  with check (public.is_responder());

drop policy if exists "Responders manage allocations" on public.allocations;
create policy "Responders manage allocations"
  on public.allocations for all
  using (public.is_responder())
  with check (public.is_responder());

-- ============================================================================
-- 7. VEHICLES, TELEMETRY & DELIVERIES
-- ============================================================================
drop policy if exists "Responders and drivers read vehicles" on public.vehicles;
create policy "Responders and drivers read vehicles"
  on public.vehicles for select
  using (public.is_responder() or assigned_driver_id = auth.uid());

drop policy if exists "Dispatchers manage vehicles" on public.vehicles;
create policy "Dispatchers manage vehicles"
  on public.vehicles for all
  using (public.is_dispatcher_or_admin())
  with check (public.is_dispatcher_or_admin());

drop policy if exists "Responders and drivers read telemetry" on public.vehicle_telemetry;
create policy "Responders and drivers read telemetry"
  on public.vehicle_telemetry for select
  using (
    public.is_responder()
    or exists (
      select 1 from public.vehicles v where v.id = vehicle_id and v.assigned_driver_id = auth.uid()
    )
  );

drop policy if exists "Dispatchers and assigned drivers insert telemetry" on public.vehicle_telemetry;
create policy "Dispatchers and assigned drivers insert telemetry"
  on public.vehicle_telemetry for insert
  with check (
    public.is_dispatcher_or_admin()
    or exists (
      select 1 from public.vehicles v where v.id = vehicle_id and v.assigned_driver_id = auth.uid()
    )
  );

drop policy if exists "Authorized roles read deliveries" on public.deliveries;
create policy "Authorized roles read deliveries"
  on public.deliveries for select
  using (
    public.is_responder()
    or driver_id = auth.uid()
    or exists (
      select 1 from public.emergency_requests r where r.id = request_id and r.citizen_id = auth.uid()
    )
  );

drop policy if exists "Dispatchers manage deliveries" on public.deliveries;
create policy "Dispatchers manage deliveries"
  on public.deliveries for all
  using (public.is_dispatcher_or_admin())
  with check (public.is_dispatcher_or_admin());

-- ============================================================================
-- 8. VOLUNTEERS & TASKS (Personal info protected from public)
-- ============================================================================
drop policy if exists "Volunteers view own profile; responders view all" on public.volunteers;
create policy "Volunteers view own profile; responders view all"
  on public.volunteers for select
  using (profile_id = auth.uid() or public.is_responder());

drop policy if exists "Authenticated user can register as volunteer" on public.volunteers;
create policy "Authenticated user can register as volunteer"
  on public.volunteers for insert
  with check (profile_id = auth.uid());

drop policy if exists "Volunteers update own record; responders manage" on public.volunteers;
create policy "Volunteers update own record; responders manage"
  on public.volunteers for update
  using (profile_id = auth.uid() or public.is_responder())
  with check (profile_id = auth.uid() or public.is_responder());

drop policy if exists "Volunteers view own tasks; responders manage tasks" on public.volunteer_tasks;
create policy "Volunteers view own tasks; responders manage tasks"
  on public.volunteer_tasks for select
  using (
    public.is_responder()
    or exists (select 1 from public.volunteers v where v.id = volunteer_id and v.profile_id = auth.uid())
  );

drop policy if exists "Volunteers update own task status; responders manage all" on public.volunteer_tasks;
create policy "Volunteers update own task status; responders manage all"
  on public.volunteer_tasks for update
  using (
    public.is_responder()
    or exists (select 1 from public.volunteers v where v.id = volunteer_id and v.profile_id = auth.uid())
  );

drop policy if exists "Responders insert volunteer tasks" on public.volunteer_tasks;
create policy "Responders insert volunteer tasks"
  on public.volunteer_tasks for insert
  with check (public.is_responder());

-- ============================================================================
-- 9. AI AGENT EXECUTIONS & NOTIFICATIONS
-- ============================================================================
drop policy if exists "Responders view and run AI executions" on public.agent_executions;
create policy "Responders view and run AI executions"
  on public.agent_executions for all
  using (public.is_responder())
  with check (public.is_responder());

drop policy if exists "Users manage own notifications" on public.notifications;
create policy "Users manage own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Responders send notifications" on public.notifications;
create policy "Responders send notifications"
  on public.notifications for insert
  with check (public.is_responder() or user_id = auth.uid());

-- ============================================================================
-- 10. STORAGE BUCKET FOR SUPPORTING IMAGES
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('request-attachments', 'request-attachments', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated users upload request attachments" on storage.objects;
create policy "Authenticated users upload request attachments"
  on storage.objects for insert
  with check (bucket_id = 'request-attachments' and auth.role() = 'authenticated');

drop policy if exists "Responders and owners view request attachments" on storage.objects;
create policy "Responders and owners view request attachments"
  on storage.objects for select
  using (bucket_id = 'request-attachments' and (public.is_responder() or owner = auth.uid()));


-- ResQFlow AI Realtime, Safe Public Submission & Tracking RPCs, and Function Permissions

-- Enable Realtime for live operational dashboards (ignore if already added)
do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
      'emergency_requests',
      'deliveries',
      'vehicles',
      'risk_alerts',
      'inventory_items',
      'notifications',
      'agent_executions'
    ])
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- Harden inventory RPCs so only authorized responders can invoke them
create or replace function public.reserve_inventory_for_request(
  p_inventory_item_id uuid,
  p_request_id uuid,
  p_quantity int,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.inventory_items%rowtype;
  v_available int;
begin
  if not public.is_responder() then
    raise exception 'Unauthorized: responder role required';
  end if;

  if p_quantity <= 0 then
    raise exception 'Reservation quantity must be greater than zero';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_inventory_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found';
  end if;

  v_available := v_item.quantity - v_item.reserved_quantity;
  if v_available < p_quantity then
    raise exception 'Insufficient available stock: requested %, available %', p_quantity, v_available;
  end if;

  update public.inventory_items
  set reserved_quantity = reserved_quantity + p_quantity
  where id = p_inventory_item_id;

  insert into public.inventory_transactions (
    item_id, centre_id, transaction_type, quantity, reference_request_id, performed_by, notes
  ) values (
    p_inventory_item_id, v_item.centre_id, 'reserve', p_quantity, p_request_id, coalesce(p_actor_id, auth.uid()),
    'Transactional stock reservation for emergency request'
  );

  return jsonb_build_object(
    'item_id', p_inventory_item_id,
    'reserved', p_quantity,
    'remaining_available', v_available - p_quantity
  );
end;
$$;

create or replace function public.dispatch_reserved_inventory(
  p_inventory_item_id uuid,
  p_request_id uuid,
  p_delivery_id uuid,
  p_quantity int,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.inventory_items%rowtype;
begin
  if not public.is_responder() then
    raise exception 'Unauthorized: responder role required';
  end if;

  if p_quantity <= 0 then
    raise exception 'Dispatch quantity must be greater than zero';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_inventory_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found';
  end if;

  if v_item.reserved_quantity < p_quantity or v_item.quantity < p_quantity then
    raise exception 'Insufficient reserved stock for dispatch';
  end if;

  update public.inventory_items
  set
    quantity = quantity - p_quantity,
    reserved_quantity = reserved_quantity - p_quantity
  where id = p_inventory_item_id;

  insert into public.inventory_transactions (
    item_id, centre_id, transaction_type, quantity, reference_request_id, reference_delivery_id, performed_by, notes
  ) values (
    p_inventory_item_id, v_item.centre_id, 'dispatch', p_quantity, p_request_id, p_delivery_id, coalesce(p_actor_id, auth.uid()),
    'Dispatched reserved stock'
  );

  return jsonb_build_object(
    'item_id', p_inventory_item_id,
    'dispatched', p_quantity,
    'remaining_quantity', v_item.quantity - p_quantity
  );
end;
$$;

revoke all on function public.reserve_inventory_for_request(uuid, uuid, int, uuid) from public, anon;
grant execute on function public.reserve_inventory_for_request(uuid, uuid, int, uuid) to authenticated;

revoke all on function public.dispatch_reserved_inventory(uuid, uuid, uuid, int, uuid) from public, anon;
grant execute on function public.dispatch_reserved_inventory(uuid, uuid, uuid, int, uuid) to authenticated;

-- Safe public/authenticated emergency request submission (allows anonymous intake without exposing SELECT RLS)
create or replace function public.submit_emergency_request(
  p_tracking_code text,
  p_category public.request_category,
  p_urgency_score numeric,
  p_priority_level text,
  p_priority_explanation jsonb,
  p_affected_people int,
  p_vulnerability_flags text[],
  p_assistance_details text,
  p_quantity_requested int,
  p_unit text,
  p_latitude double precision,
  p_longitude double precision,
  p_address_or_landmark text,
  p_location_source text,
  p_contact_method text,
  p_contact_value text,
  p_safe_contact_instructions text,
  p_accessibility_needs text,
  p_supporting_image_url text,
  p_duplicate_of_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_uid uuid := auth.uid();
begin
  insert into public.emergency_requests (
    tracking_code,
    citizen_id,
    category,
    status,
    urgency_score,
    priority_level,
    priority_explanation,
    affected_people,
    vulnerability_flags,
    assistance_details,
    quantity_requested,
    unit,
    latitude,
    longitude,
    address_or_landmark,
    location_source,
    contact_method,
    contact_value,
    safe_contact_instructions,
    accessibility_needs,
    supporting_image_url,
    duplicate_of_id,
    is_simulated
  ) values (
    p_tracking_code,
    v_uid,
    p_category,
    'submitted',
    p_urgency_score,
    p_priority_level,
    coalesce(p_priority_explanation, '{}'::jsonb),
    p_affected_people,
    coalesce(p_vulnerability_flags, '{}'),
    p_assistance_details,
    p_quantity_requested,
    p_unit,
    p_latitude,
    p_longitude,
    p_address_or_landmark,
    p_location_source,
    p_contact_method,
    p_contact_value,
    p_safe_contact_instructions,
    p_accessibility_needs,
    p_supporting_image_url,
    p_duplicate_of_id,
    false
  )
  returning id into v_id;

  insert into public.request_timeline (
    request_id, status, note, actor_id, actor_role
  ) values (
    v_id,
    'submitted',
    format('Emergency request registered (%s priority, score %s/100).', p_priority_level, p_urgency_score),
    v_uid,
    case when v_uid is not null then 'citizen' else 'public' end
  );

  return jsonb_build_object(
    'id', v_id,
    'tracking_code', p_tracking_code,
    'priority_level', p_priority_level,
    'urgency_score', p_urgency_score
  );
end;
$$;

grant execute on function public.submit_emergency_request(
  text, public.request_category, numeric, text, jsonb, int, text[], text, int, text,
  double precision, double precision, text, text, text, text, text, text, text, uuid
) to anon, authenticated;

-- Safe tracking lookup by unique tracking code (exposes status/timeline without leaking PII)
create or replace function public.lookup_request_status(p_tracking_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.emergency_requests%rowtype;
  v_timeline jsonb;
begin
  select * into v_req
  from public.emergency_requests
  where upper(tracking_code) = upper(trim(p_tracking_code));

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'status', t.status,
      'note', t.note,
      'created_at', t.created_at
    ) order by t.created_at asc
  ), '[]'::jsonb)
  into v_timeline
  from public.request_timeline t
  where t.request_id = v_req.id;

  return jsonb_build_object(
    'id', v_req.id,
    'tracking_code', v_req.tracking_code,
    'category', v_req.category,
    'status', v_req.status,
    'priority_level', v_req.priority_level,
    'affected_people', v_req.affected_people,
    'address_or_landmark', v_req.address_or_landmark,
    'no_longer_needed', v_req.no_longer_needed,
    'created_at', v_req.created_at,
    'updated_at', v_req.updated_at,
    'timeline', v_timeline
  );
end;
$$;

grant execute on function public.lookup_request_status(text) to anon, authenticated;

