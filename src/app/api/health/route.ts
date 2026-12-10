import { NextResponse } from "next/server";
import { getAiProviderStatus, getOsrmBaseUrl, isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    supabaseConfigured: isSupabaseConfigured(),
    ai: getAiProviderStatus(),
    osrmBaseUrl: getOsrmBaseUrl(),
    timestamp: new Date().toISOString(),
  });
}
