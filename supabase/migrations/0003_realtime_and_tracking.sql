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
