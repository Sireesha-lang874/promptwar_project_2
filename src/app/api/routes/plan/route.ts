import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { planIntelligentRoute } from "@/lib/routing";
import { DEMO_ALERTS } from "@/lib/demo-data";
import type { RiskAlert } from "@/types/database";

const RoutePlanSchema = z.object({
  origin: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    label: z.string().optional(),
  }),
  destination: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    label: z.string().optional(),
  }),
  waypoints: z
    .array(
      z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        label: z.string().optional(),
      })
    )
    .optional(),
  useDemoAlerts: z.boolean().optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = RoutePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  let activeAlerts: RiskAlert[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("risk_alerts")
        .select("*")
        .neq("status", "resolved");
      activeAlerts = (data as RiskAlert[] | null) ?? [];
    }
  } else if (parsed.data.useDemoAlerts) {
    activeAlerts = DEMO_ALERTS;
  }

  const plan = await planIntelligentRoute({
    origin: parsed.data.origin,
    destination: parsed.data.destination,
    waypoints: parsed.data.waypoints,
    activeAlerts,
  });

  return NextResponse.json({ plan });
}
