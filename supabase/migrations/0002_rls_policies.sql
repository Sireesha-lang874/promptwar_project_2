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
