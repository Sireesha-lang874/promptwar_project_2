import { NextResponse } from "next/server";
import { z } from "zod";
import { DISPATCHER_ROLES, getAuthSession, hasRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const DispatchSchema = z.object({
  requestId: z.string().uuid(),
  allocationId: z.string().uuid(),
  originCentreId: z.string().uuid(),
  vehicleId: z.string().uuid(),
  distanceKm: z.number().positive(),
  etaMinutes: z.number().int().positive(),
  routeConfidence: z.enum(["verified", "caution", "unverified", "high_risk"]),
  routeSource: z.string(),
  routeGeometry: z.array(z.tuple([z.number(), z.number()])).optional(),
  knownHazards: z
    .array(
      z.object({
        title: z.string(),
        severity: z.enum(["low", "moderate", "high", "critical"]),
        source: z.string(),
      })
    )
    .default([]),
  highRiskExplicitApproval: z.boolean().default(false),
});

export async function POST(request: Request) {
  const session = await getAuthSession();
  if (!session.supabaseConfigured) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (!session.authenticated || !session.userId || !hasRole(session.profile?.role, DISPATCHER_ROLES)) {
    return NextResponse.json(
      { error: "Dispatcher or Admin role required to approve dispatches." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = DispatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid dispatch payload" }, { status: 400 });
  }

  const d = parsed.data;
  if (d.routeConfidence === "high_risk" && !d.highRiskExplicitApproval) {
    return NextResponse.json(
      {
        error:
          "High-risk route requires explicit dispatcher hazard acknowledgment before dispatch.",
      },
      { status: 422 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const deliveryCode = `DEL-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const etaAt = new Date(Date.now() + d.etaMinutes * 60000).toISOString();

  const { data: delivery, error: delError } = await supabase
    .from("deliveries")
    .insert({
      delivery_code: deliveryCode,
      request_id: d.requestId,
      allocation_id: d.allocationId,
      origin_centre_id: d.originCentreId,
      vehicle_id: d.vehicleId,
      status: "dispatched",
      route_geometry: d.routeGeometry ?? null,
      distance_km: d.distanceKm,
      eta_minutes: d.etaMinutes,
      estimated_arrival_at: etaAt,
      route_confidence: d.routeConfidence,
      route_source: d.routeSource,
      known_hazards: d.knownHazards,
      high_risk_approved_by: d.routeConfidence === "high_risk" ? session.userId : null,
      dispatched_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (delError || !delivery) {
    return NextResponse.json(
      { error: delError?.message ?? "Failed to create delivery" },
      { status: 500 }
    );
  }

  await Promise.all([
    supabase
      .from("vehicles")
      .update({ availability: "in_transit" })
      .eq("id", d.vehicleId),
    supabase
      .from("emergency_requests")
      .update({ status: "dispatched" })
      .eq("id", d.requestId),
    supabase
      .from("allocations")
      .update({ status: "dispatched" })
      .eq("id", d.allocationId),
    supabase.from("request_timeline").insert({
      request_id: d.requestId,
      status: "dispatched",
      note: `Delivery ${deliveryCode} dispatched (route confidence: ${d.routeConfidence}).`,
      actor_id: session.userId,
      actor_role: session.profile?.role ?? "dispatcher",
    }),
  ]);

  return NextResponse.json({ delivery }, { status: 201 });
}
