"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Search, ShieldAlert } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences-provider";
import { DEMO_REQUESTS } from "@/lib/demo-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface TrackedPayload {
  id: string;
  tracking_code: string;
  category: string;
  status: string;
  priority_level: string;
  affected_people: number;
  address_or_landmark: string;
  no_longer_needed: boolean;
  created_at: string;
  updated_at: string;
  is_simulated?: boolean;
  timeline: Array<{ status: string; note: string | null; created_at: string }>;
}

const LIFECYCLE_STEPS = [
  "submitted",
  "verified",
  "prioritized",
  "supplies_reserved",
  "dispatch_approved",
  "vehicle_assigned",
  "dispatched",
  "in_transit",
  "delivered",
  "delivery_confirmed",
];

function TrackRequestContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const { demoSimulationEnabled } = useAppPreferences();

  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedPayload | null>(null);

  async function lookup(targetCode: string) {
    if (!targetCode.trim()) return;
    setErrorMsg(null);
    setLoading(true);

    try {
      if (demoSimulationEnabled && targetCode.trim().toUpperCase().startsWith("DEMO-")) {
        const match = DEMO_REQUESTS.find(
          (r) => r.tracking_code.toUpperCase() === targetCode.trim().toUpperCase()
        );
        if (match) {
          setResult({
            id: match.id,
            tracking_code: match.tracking_code,
            category: match.category,
            status: match.status,
            priority_level: match.priority_level,
            affected_people: match.affected_people,
            address_or_landmark: match.address_or_landmark,
            no_longer_needed: match.no_longer_needed,
            created_at: match.created_at,
            updated_at: match.updated_at,
            is_simulated: true,
            timeline: [
              {
                status: "submitted",
                note: "Simulated demo request created.",
                created_at: match.created_at,
              },
              {
                status: match.status,
                note: "Simulated status progression for demo inspection.",
                created_at: match.updated_at,
              },
            ],
          });
          setLoading(false);
          return;
        }
      }

      const res = await fetch(
        `/api/requests/track?code=${encodeURIComponent(targetCode.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Could not find request.");
        setResult(null);
        return;
      }
      setResult(data.tracking);
    } catch {
      setErrorMsg("Unable to reach tracking server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialCode) return;
    const id = window.requestAnimationFrame(() => {
      void lookup(initialCode);
    });
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const currentIdx = result ? LIFECYCLE_STEPS.indexOf(result.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#292235]">
          Track Emergency Request Status
        </h1>
        <p className="text-[#665B72]">
          Enter your unique Tracking ID (e.g. <code className="font-mono">REQ-2026-...</code>
          {demoSimulationEnabled ? " or DEMO-REQ-1001" : ""}) to view live dispatch
          progress.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup(code);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter Tracking ID (e.g. REQ-2026-AB12)"
              aria-label="Tracking ID"
              className="font-mono"
            />
            <Button type="submit" disabled={loading}>
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? "Searching..." : "Check Status"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-sm text-[#B91C1C]"
        >
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="font-mono text-2xl">
                  {result.tracking_code}
                </CardTitle>
                <CardDescription>
                  {result.category.replaceAll("_", " ")} · {result.affected_people} person(s) ·{" "}
                  {result.address_or_landmark}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {result.is_simulated && (
                  <Badge variant="simulated">SIMULATED DEMO</Badge>
                )}
                <Badge variant={result.priority_level === "critical" ? "critical" : "default"}>
                  {result.status.replaceAll("_", " ").toUpperCase()}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 10-step delivery lifecycle bar */}
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#665B72]">
                10-Stage Delivery Lifecycle
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {LIFECYCLE_STEPS.map((step, i) => {
                  const completed = currentIdx >= i;
                  return (
                    <div
                      key={step}
                      className={`rounded-xl border p-2.5 text-xs ${
                        completed
                          ? "border-[#6F45A8] bg-[#EDE1FF] text-[#452568] font-semibold"
                          : "border-[#EADCF5] bg-[#FFF8FC] text-[#665B72]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#6F45A8]" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0 opacity-50" />
                        )}
                        <span className="truncate">{step.replaceAll("_", " ")}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Event history */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#292235]">
                Verified Status Timeline
              </h3>
              <div className="space-y-2">
                {result.timeline.map((ev, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-4 rounded-xl border border-[#EADCF5] bg-[#FFF8FC] p-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#452568]">
                        {ev.status.replaceAll("_", " ").toUpperCase()}
                      </span>
                      {ev.note && <p className="text-[#665B72] mt-0.5">{ev.note}</p>}
                    </div>
                    <span className="shrink-0 text-[#665B72]">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#665B72]">Loading tracker...</div>}>
      <TrackRequestContent />
    </Suspense>
  );
}
