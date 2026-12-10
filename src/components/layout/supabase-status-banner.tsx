"use client";

import Link from "next/link";
import { AlertTriangle, Database, FlaskConical } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences-provider";
import { Button } from "@/components/ui/button";

interface SupabaseStatusBannerProps {
  supabaseConfigured: boolean;
}

export function SupabaseStatusBanner({
  supabaseConfigured,
}: SupabaseStatusBannerProps) {
  const { demoSimulationEnabled, setDemoSimulationEnabled } =
    useAppPreferences();

  if (supabaseConfigured && !demoSimulationEnabled) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="System connection and simulation status"
      className="border-b border-[#DCC8FA] bg-[#FCEAF3] px-4 py-2.5 text-xs sm:text-sm text-[#292235]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        {!supabaseConfigured ? (
          <div className="flex items-center gap-2.5">
            <Database
              className="h-4 w-4 shrink-0 text-[#6F45A8]"
              aria-hidden="true"
            />
            <span>
              <strong>Supabase Not Connected Yet:</strong> Live authentication,
              database persistence, and real-time sync activate once{" "}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs">
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
              </code>{" "}
              are configured.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <FlaskConical
              className="h-4 w-4 shrink-0 text-[#6F45A8]"
              aria-hidden="true"
            />
            <span>
              <strong>SIMULATED DEMO MODE ACTIVE:</strong> Displayed incidents,
              telemetry, and alerts are clearly labelled simulation scenarios.
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={demoSimulationEnabled ? "default" : "outline"}
            onClick={() => setDemoSimulationEnabled(!demoSimulationEnabled)}
            aria-pressed={demoSimulationEnabled}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {demoSimulationEnabled
              ? "Exit Demo Simulation"
              : "Preview Demo Simulation"}
          </Button>
          {!supabaseConfigured && (
            <Button asChild size="sm" variant="secondary">
              <Link href="/setup">Setup Guide</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
