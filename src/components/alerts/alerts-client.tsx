"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Plus, ShieldAlert } from "lucide-react";
import { OperationalGuard } from "@/components/layout/operational-guard";
import { LeafletMap } from "@/components/maps/leaflet-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { DEMO_ALERTS } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { RiskAlert, SeverityLevel } from "@/types/database";

export function AlertsClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Risk Alerts & Disaster Intelligence"
    >
      {({ isDemoMode }) => <AlertsInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function AlertsInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const [alerts, setAlerts] = useState<RiskAlert[]>(
    isDemoMode ? DEMO_ALERTS : snapshot.alerts
  );
  const [title, setTitle] = useState("");
  const [region, setRegion] = useState("");
  const [alertType, setAlertType] = useState<RiskAlert["alert_type"]>("road_closure");
  const [severity, setSeverity] = useState<SeverityLevel>("high");
  const [sourceAttribution, setSourceAttribution] = useState(
    "Verified Field Incident Report"
  );
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handlePublishAlert(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setFeedback("Simulated Demo Mode: Connect live Supabase to publish alerts.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("risk_alerts")
      .insert({
        title: title.trim(),
        region: region.trim(),
        alert_type: alertType,
        severity,
        source_attribution: sourceAttribution.trim(),
        description: description.trim(),
        latitude: 16.85,
        longitude: 82.12,
        radius_km: 6,
      })
      .select("*")
      .single();

    if (error) {
      setFeedback(`Error: ${error.message}`);
      return;
    }
    if (data) {
      setAlerts((prev) => [data as RiskAlert, ...prev]);
      setTitle("");
      setDescription("");
      setFeedback("Risk alert published.");
    }
  }

  async function updateAlertStatus(id: string, status: "acknowledged" | "escalated") {
    if (isDemoMode) {
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("risk_alerts")
      .update({ status, acknowledged_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (data) {
      setAlerts((prev) => prev.map((a) => (a.id === id ? (data as RiskAlert) : a)));
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Risk Alerts & Disaster Intelligence
        </h1>
        <p className="text-sm text-[#665B72]">
          Every alert carries explicit source attribution and timestamps. Simulated scenarios are never presented as official weather or government bulletins.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Affected Area Visualization</CardTitle>
          </CardHeader>
          <CardContent>
            <LeafletMap
              center={[16.8, 82.12]}
              zoom={9}
              circles={alerts
                .filter((a) => a.latitude != null && a.longitude != null)
                .map((a) => ({
                  id: a.id,
                  lat: a.latitude!,
                  lng: a.longitude!,
                  radiusMeters: (a.radius_km ?? 5) * 1000,
                  color: a.severity === "critical" ? "#B91C1C" : "#B45309",
                  label: `${a.title} (${a.source_attribution})`,
                }))}
              heightClassName="h-[340px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-4 w-4 text-[#6F45A8]" />
              Log Verified Risk / Road Closure Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublishAlert} className="space-y-3">
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Alert title (e.g., Bridge A42 flooded)"
              />
              <div className="grid grid-cols-2 gap-2">
                <NativeSelect
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value as RiskAlert["alert_type"])}
                >
                  <option value="road_closure">Road Closure</option>
                  <option value="flood">Flood Alert</option>
                  <option value="weather">Weather Advisory</option>
                  <option value="delivery_risk">Delivery Risk</option>
                  <option value="centre_disruption">Centre Disruption</option>
                  <option value="official_advisory">Official Advisory</option>
                </NativeSelect>
                <NativeSelect
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </NativeSelect>
              </div>
              <Input
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Affected corridor or region"
              />
              <Input
                required
                value={sourceAttribution}
                onChange={(e) => setSourceAttribution(e.target.value)}
                placeholder="Source attribution"
              />
              <Textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Operational impact and recommended precautions..."
                className="min-h-[80px]"
              />
              {feedback && <p className="text-xs text-[#452568]">{feedback}</p>}
              <Button type="submit" className="w-full">
                Publish Alert
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => (
          <Card key={alert.id}>
            <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#B91C1C]" />
                  <span className="font-bold text-[#292235]">{alert.title}</span>
                  <Badge variant={alert.severity === "critical" ? "critical" : "warning"}>
                    {alert.severity.toUpperCase()}
                  </Badge>
                  <Badge variant="default">{alert.status}</Badge>
                  {alert.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
                </div>
                <p className="text-sm text-[#665B72]">{alert.description}</p>
                <p className="text-xs text-[#665B72]">
                  Region: <strong>{alert.region}</strong> · Source:{" "}
                  <strong>{alert.source_attribution}</strong> · Issued{" "}
                  {formatRelativeTime(alert.issued_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => updateAlertStatus(alert.id, "acknowledged")}
                >
                  <Check className="h-4 w-4" />
                  Acknowledge
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => updateAlertStatus(alert.id, "escalated")}
                >
                  <AlertTriangle className="h-4 w-4" />
                  Escalate
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
