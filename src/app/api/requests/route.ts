import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { scoreEmergencyRequest } from "@/lib/agents/deterministic-rules";
import type { Disaster, EmergencyRequest } from "@/types/database";

const CreateRequestSchema = z.object({
  category: z.enum([
    "food",
    "drinking_water",
    "medical_assistance",
    "medicines",
    "shelter",
    "hygiene_supplies",
    "childcare_essentials",
    "elderly_assistance",
    "other",
  ]),
  affectedPeople: z.number().int().min(1).max(50000),
  vulnerabilityFlags: z.array(z.string()).default([]),
  assistanceDetails: z.string().min(5).max(2000),
  quantityRequested: z.number().int().min(1).max(100000).default(1),
  unit: z.string().min(1).max(40).default("kits"),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  addressOrLandmark: z.string().min(3).max(500),
  locationSource: z.enum(["gps", "map_pin", "manual"]).default("manual"),
  contactMethod: z.string().min(2).max(50).default("phone"),
  contactValue: z.string().min(3).max(150),
  safeContactInstructions: z.string().max(500).nullable().optional(),
  accessibilityNeeds: z.string().max(500).nullable().optional(),
  supportingImageUrl: z.string().max(1000).nullable().optional(),
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured yet.", configured: false, requests: [] },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // RLS enforces citizen sees own requests and responders see all
  const { data, error } = await supabase
    .from("emergency_requests")
    .select("*")
    .order("urgency_score", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ requests: data ?? [] });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cannot confirm emergency request: Supabase backend is not connected yet. Please call official emergency services (112 / 911) or connect Supabase first.",
        configured: false,
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = CreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const { data: activeDisasters } = await supabase
    .from("disasters")
    .select("*")
    .neq("status", "resolved");

  const { data: recentRequests } = await supabase
    .from("emergency_requests")
    .select("id, tracking_code, category, latitude, longitude, status, no_longer_needed")
    .order("created_at", { ascending: false })
    .limit(100);

  const v = parsed.data;
  const scoring = scoreEmergencyRequest(
    {
      category: v.category,
      affected_people: v.affectedPeople,
      vulnerability_flags: v.vulnerabilityFlags,
      latitude: v.latitude ?? null,
      longitude: v.longitude ?? null,
      no_longer_needed: false,
    },
    (activeDisasters as Disaster[] | null) ?? [],
    (recentRequests as EmergencyRequest[] | null) ?? []
  );

  const trackingCode = `REQ-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;

  const { data: submitted, error } = await supabase.rpc(
    "submit_emergency_request",
    {
      p_tracking_code: trackingCode,
      p_category: v.category,
      p_urgency_score: scoring.urgencyScore,
      p_priority_level: scoring.priorityLevel,
      p_priority_explanation: scoring.explanation,
      p_affected_people: v.affectedPeople,
      p_vulnerability_flags: v.vulnerabilityFlags,
      p_assistance_details: v.assistanceDetails,
      p_quantity_requested: v.quantityRequested,
      p_unit: v.unit,
      p_latitude: v.latitude ?? null,
      p_longitude: v.longitude ?? null,
      p_address_or_landmark: v.addressOrLandmark,
      p_location_source: v.locationSource,
      p_contact_method: v.contactMethod,
      p_contact_value: v.contactValue,
      p_safe_contact_instructions: v.safeContactInstructions ?? null,
      p_accessibility_needs: v.accessibilityNeeds ?? null,
      p_supporting_image_url: v.supportingImageUrl ?? null,
      p_duplicate_of_id: scoring.possibleDuplicateId,
    }
  );

  if (error || !submitted) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to persist emergency request" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      confirmed: true,
      request: submitted,
      trackingCode: submitted.tracking_code,
      duplicateWarning: scoring.explanation.duplicate_warning ?? null,
    },
    { status: 201 }
  );
}
