import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession, hasRole, RESPONDER_ROLES } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ReserveSchema = z.object({
  inventoryItemId: z.string().uuid(),
  requestId: z.string().uuid(),
  centreId: z.string().uuid(),
  quantity: z.number().int().min(1),
  rationale: z.string().min(3).max(1000),
});

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session.supabaseConfigured) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (!session.authenticated || !session.userId || !hasRole(session.profile?.role, RESPONDER_ROLES)) {
    return NextResponse.json({ error: "Responder role required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ReserveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reservation request" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "reserve_inventory_for_request",
    {
      p_inventory_item_id: parsed.data.inventoryItemId,
      p_request_id: parsed.data.requestId,
      p_quantity: parsed.data.quantity,
      p_actor_id: session.userId,
    }
  );

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 409 });
  }

  const { data: allocation, error: allocError } = await supabase
    .from("allocations")
    .insert({
      request_id: parsed.data.requestId,
      centre_id: parsed.data.centreId,
      inventory_item_id: parsed.data.inventoryItemId,
      quantity_allocated: parsed.data.quantity,
      rationale: parsed.data.rationale,
      status: "approved",
      approved_by: session.userId,
      approved_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (allocError) {
    return NextResponse.json({ error: allocError.message }, { status: 500 });
  }

  await supabase
    .from("emergency_requests")
    .update({ status: "supplies_reserved" })
    .eq("id", parsed.data.requestId);

  await supabase.from("request_timeline").insert({
    request_id: parsed.data.requestId,
    status: "supplies_reserved",
    note: `Reserved ${parsed.data.quantity} unit(s) via transactional lock.`,
    actor_id: session.userId,
    actor_role: session.profile?.role ?? "responder",
  });

  return NextResponse.json({ reservation: rpcData, allocation });
}
