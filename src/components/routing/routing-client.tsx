"use client";

import React, { useState } from "react";
import { AlertTriangle, Compass, Route, ShieldAlert, ShieldCheck } from "lucide-react";
import { OperationalGuard } from "@/components/layout/operational-guard";
import { LeafletMap } from "@/components/maps/leaflet-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { DEMO_ALERTS, DEMO_CENTRES, DEMO_REQUESTS } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import type { RoutePlanResult } from "@/lib/routing";

export function RoutingClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Intelligent Hazard-Aware Route Planning"
    >
      {({ isDemoMode }) => <RoutingInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function RoutingInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const centres = isDemoMode ? DEMO_CENTRES : snapshot.centres;
  const requests = (isDemoMode ? DEMO_REQUESTS : snapshot.requests).filter(
    (r) => r.latitude != null && r.longitude != null
  );
  const alerts = isDemoMode ? DEMO_ALERTS : snapshot.alerts;

  const [originLat, setOriginLat] = useState(centres[0]?.latitude ?? 16.9604);
  const [originLng, setOriginLng] = useState(centres[0]?.longitude ?? 82.2381);
  const [destLat, setDestLat] = useState(requests[0]?.latitude ?? 16.72);
  const [destLng, setDestLng] = useState(requests[0]?.longitude ?? 82.11);
  const [planning, setPlanning] = useState(false);
  const [plan, setPlan] = useState<RoutePlanResult | null>(null);
  const [highRiskAcknowledged, setHighRiskAcknowledged] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function calculateRoute() {
    setPlanning(true);
    setErrorMsg(null);
    setHighRiskAcknowledged(false);

    try {
      const res = await fetch("/api/routes/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: { lat: Number(originLat), lng: Number(originLng), label: "Origin Centre" },
          destination: { lat: Number(destLat), lng: Number(destLng), label: "Destination" },
          useDemoAlerts: isDemoMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Route planning failed");
        return;
      }
      setPlan(data.plan);
    } catch {
      setErrorMsg("Unable to reach route planning service.");
    } finally {
      setPlanning(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Intelligent Route Planning
        </h1>
        <p className="text-sm text-[#665B72]">
          Uses OSRM road geometry cross-checked against active incident and road-closure alerts. Never assumes a route is safe without verified data.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Compass className="h-5 w-5 text-[#6F45A8]" />
              Route Parameters
            </CardTitle>
            <CardDescription>
              Select pickup relief centre and target emergency request
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {centres.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Pickup Relief Centre</label>
                <NativeSelect
                  onChange={(e) => {
                    const found = centres.find((c) => c.id === e.target.value);
                    if (found) {
                      setOriginLat(found.latitude);
                      setOriginLng(found.longitude);
                    }
                  }}
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            {requests.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Destination Request</label>
                <NativeSelect
                  onChange={(e) => {
                    const found = requests.find((r) => r.id === e.target.value);
                    if (found && found.latitude != null && found.longitude != null) {
                      setDestLat(found.latitude);
                      setDestLng(found.longitude);
                    }
                  }}
                >
                  {requests.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.tracking_code} — {r.address_or_landmark}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold">Origin Lat</label>
                <Input
                  type="number"
                  step="any"
                  value={originLat}
                  onChange={(e) => setOriginLat(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Origin Lng</label>
                <Input
                  type="number"
                  step="any"
                  value={originLng}
                  onChange={(e) => setOriginLng(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Dest Lat</label>
                <Input
                  type="number"
                  step="any"
                  value={destLat}
                  onChange={(e) => setDestLat(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Dest Lng</label>
                <Input
                  type="number"
                  step="any"
                  value={destLng}
                  onChange={(e) => setDestLng(Number(e.target.value))}
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-[#B91C1C] font-medium">{errorMsg}</p>
            )}

            <Button type="button" className="w-full" onClick={calculateRoute} disabled={planning}>
              <Route className="h-4 w-4" />
              {planning ? "Evaluating Corridor..." : "Calculate Safe Route"}
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Route Corridor & Hazard Overlay</CardTitle>
                <CardDescription>
                  Shaded circles indicate active hazard or road closure alerts
                </CardDescription>
              </div>
              {plan && (
                <Badge
                  variant={
                    plan.routeConfidence === "verified"
                      ? "success"
                      : plan.routeConfidence === "high_risk"
                        ? "critical"
                        : "warning"
                  }
                >
                  Confidence: {plan.routeConfidence.toUpperCase()}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <LeafletMap
              center={[(originLat + destLat) / 2, (originLng + destLng) / 2]}
              zoom={10}
              markers={[
                { id: "orig", lat: originLat, lng: originLng, title: "Pickup Centre", color: "purple" },
                { id: "dest", lat: destLat, lng: destLng, title: "Emergency Destination", color: "pink" },
              ]}
              circles={alerts
                .filter((a) => a.latitude != null && a.longitude != null && a.status !== "resolved")
                .map((a) => ({
                  id: a.id,
                  lat: a.latitude!,
                  lng: a.longitude!,
                  radiusMeters: (a.radius_km ?? 4) * 1000,
                  color: a.severity === "critical" ? "#B91C1C" : "#B45309",
                  label: a.title,
                }))}
              polylines={
                plan
                  ? [
                      {
                        id: "route-main",
                        points: plan.geometry,
                        color:
                          plan.routeConfidence === "high_risk" ? "#B91C1C" : "#6F45A8",
                        dashed: plan.routeConfidence === "unverified",
                        label: `${plan.distanceKm} km · ${plan.etaMinutes} mins`,
                      },
                    ]
                  : []
              }
              heightClassName="h-[340px]"
            />

            {plan && (
              <div className="space-y-4 rounded-2xl border border-[#EADCF5] bg-[#FFF8FC] p-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-[#665B72] block">Distance</span>
                    <strong>{plan.distanceKm} km</strong>
                  </div>
                  <div>
                    <span className="text-xs text-[#665B72] block">Estimated ETA</span>
                    <strong>{plan.etaMinutes} mins</strong>
                  </div>
                  <div>
                    <span className="text-xs text-[#665B72] block">Source</span>
                    <strong className="text-xs">{plan.routeSource}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-[#665B72] block">Evaluated At</span>
                    <strong className="text-xs">
                      {new Date(plan.lastUpdated).toLocaleTimeString()}
                    </strong>
                  </div>
                </div>

                <div
                  className={`flex items-start gap-2.5 rounded-xl p-3 text-xs ${
                    plan.routeConfidence === "high_risk"
                      ? "bg-[#FEE2E2] text-[#B91C1C]"
                      : plan.routeConfidence === "verified"
                        ? "bg-[#DCFCE7] text-[#146C43]"
                        : "bg-[#FEF3C7] text-[#9A3412]"
                  }`}
                >
                  {plan.routeConfidence === "verified" ? (
                    <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{plan.safetyNotice}</span>
                </div>

                {plan.hazards.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#292235]">
                      Detected Corridor Hazards ({plan.hazards.length})
                    </span>
                    {plan.hazards.map((h) => (
                      <div
                        key={h.alertId}
                        className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-white p-2.5 text-xs"
                      >
                        <div>
                          <strong className="text-[#B91C1C]">{h.title}</strong>
                          <span className="block text-[#665B72]">Source: {h.source}</span>
                        </div>
                        <Badge variant="critical">{h.severity.toUpperCase()}</Badge>
                      </div>
                    ))}
                  </div>
                )}

                {plan.requiresDispatcherApproval && (
                  <label className="flex items-start gap-2.5 rounded-xl border border-[#B91C1C] bg-white p-3 text-xs text-[#292235] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={highRiskAcknowledged}
                      onChange={(e) => setHighRiskAcknowledged(e.target.checked)}
                      className="h-4 w-4 mt-0.5 accent-[#B91C1C]"
                    />
                    <span>
                      <ShieldAlert className="inline h-3.5 w-3.5 text-[#B91C1C] mr-1" />
                      <strong>Dispatcher High-Risk Authorization:</strong> I acknowledge active corridor hazards and verify that an appropriate vehicle (e.g., boat / 4x4) is assigned.
                    </span>
                  </label>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
