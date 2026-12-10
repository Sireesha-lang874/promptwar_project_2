import { NextResponse } from "next/server";
import { getAuthSession, hasRole, RESPONDER_ROLES } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { runSwarmOrchestration } from "@/lib/agents/orchestrator";
import {
  DEMO_ALERTS,
  DEMO_CENTRES,
  DEMO_DELIVERIES,
  DEMO_DISASTERS,
  DEMO_INVENTORY,
  DEMO_REQUESTS,
  DEMO_VEHICLES,
} from "@/lib/demo-data";
import type {
  Delivery,
  Disaster,
  EmergencyRequest,
  InventoryItem,
  ReliefCentre,
  RiskAlert,
  Vehicle,
} from "@/types/database";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const demoMode = Boolean(body?.demoMode);

  if (demoMode && !isSupabaseConfigured()) {
    const result = await runSwarmOrchestration({
      disasters: DEMO_DISASTERS,
      requests: DEMO_REQUESTS,
      inventory: DEMO_INVENTORY,
      centres: DEMO_CENTRES,
      vehicles: DEMO_VEHICLES,
      deliveries: DEMO_DELIVERIES,
      alerts: DEMO_ALERTS,
      isSimulated: true,
    });
    return NextResponse.json({ result });
  }

  const session = await getAuthSession();
  if (!session.supabaseConfigured) {
    return NextResponse.json(
      { error: "Supabase not connected. Enable demoMode to run on simulated demo data." },
      { status: 503 }
    );
  }
  if (!session.authenticated || !hasRole(session.profile?.role, RESPONDER_ROLES)) {
    return NextResponse.json(
      { error: "Authorized responder role required to run live AI swarm orchestration." },
      { status: 403 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable" }, { status: 503 });
  }

  const [disastersRes, requestsRes, inventoryRes, centresRes, vehiclesRes, deliveriesRes, alertsRes] =
    await Promise.all([
      supabase.from("disasters").select("*").neq("status", "resolved"),
      supabase.from("emergency_requests").select("*").eq("no_longer_needed", false),
      supabase.from("inventory_items").select("*"),
      supabase.from("relief_centres").select("*"),
      supabase.from("vehicles").select("*"),
      supabase.from("deliveries").select("*"),
      supabase.from("risk_alerts").select("*").neq("status", "resolved"),
    ]);

  const result = await runSwarmOrchestration({
    disasters: (disastersRes.data as Disaster[] | null) ?? [],
    requests: (requestsRes.data as EmergencyRequest[] | null) ?? [],
    inventory: (inventoryRes.data as InventoryItem[] | null) ?? [],
    centres: (centresRes.data as ReliefCentre[] | null) ?? [],
    vehicles: (vehiclesRes.data as Vehicle[] | null) ?? [],
    deliveries: (deliveriesRes.data as Delivery[] | null) ?? [],
    alerts: (alertsRes.data as RiskAlert[] | null) ?? [],
    isSimulated: false,
  });

  if (result.executions.length > 0) {
    await supabase.from("agent_executions").insert(result.executions);
  }

  return NextResponse.json({ result });
}
