import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "Tracking code is required" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet", configured: false },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("lookup_request_status", {
    p_tracking_code: code,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  return NextResponse.json({ tracking: data });
}

const UpdateRequestSchema = z.object({
  id: z.string().uuid(),
  noLongerNeeded: z.boolean().optional(),
  assistanceDetails: z.string().min(5).max(2000).optional(),
  affectedPeople: z.number().int().min(1).max(50000).optional(),
});

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to modify your request" }, { status: 401 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.noLongerNeeded !== undefined) {
    updates.no_longer_needed = parsed.data.noLongerNeeded;
    if (parsed.data.noLongerNeeded) {
      updates.status = "cancelled";
    }
  }
  if (parsed.data.assistanceDetails !== undefined) {
    updates.assistance_details = parsed.data.assistanceDetails;
  }
  if (parsed.data.affectedPeople !== undefined) {
    updates.affected_people = parsed.data.affectedPeople;
  }

  const { data, error } = await supabase
    .from("emergency_requests")
    .update(updates)
    .eq("id", parsed.data.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  await supabase.from("request_timeline").insert({
    request_id: data.id,
    status: data.status,
    note: parsed.data.noLongerNeeded
      ? "Citizen confirmed assistance is no longer needed."
      : "Citizen updated request details.",
    actor_id: user.id,
    actor_role: "citizen",
  });

  return NextResponse.json({ request: data });
}
