"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  Building2,
  Clock,
  ShieldAlert,
  Truck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import {
  DEMO_ALERTS,
  DEMO_CENTRES,
  DEMO_DELIVERIES,
  DEMO_DISASTERS,
  DEMO_INVENTORY,
  DEMO_REQUESTS,
  DEMO_VEHICLES,
  DEMO_VOLUNTEERS,
} from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { formatRelativeTime } from "@/lib/utils";

export function CommandDashboardClient({
  snapshot,
}: {
  snapshot: OperationalSnapshot;
}) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Emergency Command Dashboard"
    >
      {({ isDemoMode }) => (
        <DashboardInner snapshot={snapshot} isDemoMode={isDemoMode} />
      )}
    </OperationalGuard>
  );
}

function DashboardInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const disasters = isDemoMode ? DEMO_DISASTERS : snapshot.disasters;
  const requests = isDemoMode ? DEMO_REQUESTS : snapshot.requests;
  const centres = isDemoMode ? DEMO_CENTRES : snapshot.centres;
  const inventory = isDemoMode ? DEMO_INVENTORY : snapshot.inventory;
  const vehicles = isDemoMode ? DEMO_VEHICLES : snapshot.vehicles;
  const deliveries = isDemoMode ? DEMO_DELIVERIES : snapshot.deliveries;
  const alerts = isDemoMode ? DEMO_ALERTS : snapshot.alerts;
  const volunteers = isDemoMode ? DEMO_VOLUNTEERS : snapshot.volunteers;

  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [runningBrief, setRunningBrief] = useState(false);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (priorityFilter !== "all" && r.priority_level !== priorityFilter) {
        return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) {
        return false;
      }
      if (
        searchQuery.trim() &&
        !`${r.tracking_code} ${r.address_or_landmark} ${r.assistance_details}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [requests, priorityFilter, statusFilter, searchQuery]);

  const metrics = useMemo(() => {
    const critical = requests.filter(
      (r) => r.priority_level === "critical" && !r.no_longer_needed
    ).length;
    const pending = requests.filter((r) =>
      ["submitted", "verified", "prioritized", "awaiting_verification"].includes(
        r.status
      )
    ).length;
    const totalAvailableUnits = inventory.reduce(
      (sum, item) => sum + Math.max(0, item.quantity - item.reserved_quantity),
      0
    );
    const shortages = inventory.filter(
      (i) => i.quantity - i.reserved_quantity <= i.reorder_threshold
    ).length;
    const activeVehicles = vehicles.filter(
      (v) => v.availability === "available" || v.availability === "in_transit"
    ).length;
    const delayedDeliveries = deliveries.filter(
      (d) => d.status === "delayed" || d.status === "failed"
    ).length;
    const inProgressDeliveries = deliveries.filter((d) =>
      ["dispatched", "in_transit"].includes(d.status)
    ).length;
    const availableVolunteers = volunteers.filter(
      (v) => v.availability_status === "available"
    ).length;

    return {
      activeDisasters: disasters.filter((d) => d.status !== "resolved").length,
      totalRequests: requests.length,
      critical,
      pending,
      totalAvailableUnits,
      shortages,
      activeVehicles,
      availableVolunteers,
      operationalCentres: centres.filter(
        (c) => c.operational_status === "operational"
      ).length,
      inProgressDeliveries,
      delayedDeliveries,
      activeAlerts: alerts.filter((a) => a.status !== "resolved").length,
    };
  }, [disasters, requests, inventory, vehicles, deliveries, volunteers, centres, alerts]);

  const chartData = useMemo(() => {
    const byCategory = new Map<string, { category: string; requested: number; available: number }>();
    for (const r of requests) {
      const key = r.category.replaceAll("_", " ");
      const curr = byCategory.get(key) ?? { category: key, requested: 0, available: 0 };
      curr.requested += r.quantity_requested;
      byCategory.set(key, curr);
    }
    for (const item of inventory) {
      const key = item.category.replaceAll("_", " ");
      const curr = byCategory.get(key) ?? { category: key, requested: 0, available: 0 };
      curr.available += Math.max(0, item.quantity - item.reserved_quantity);
      byCategory.set(key, curr);
    }
    return Array.from(byCategory.values()).slice(0, 6);
  }, [requests, inventory]);

  const mapMarkers = useMemo(() => {
    const items: Array<{
      id: string;
      lat: number;
      lng: number;
      title: string;
      subtitle: string;
      color: "purple" | "critical" | "warning" | "success" | "pink" | "blue";
      isSimulated?: boolean;
    }> = [];

    for (const r of filteredRequests) {
      if (r.latitude == null || r.longitude == null) continue;
      items.push({
        id: r.id,
        lat: r.latitude,
        lng: r.longitude,
        title: `${r.tracking_code} (${r.priority_level.toUpperCase()})`,
        subtitle: `${r.category.replaceAll("_", " ")} · ${r.affected_people} people`,
        color: r.priority_level === "critical" ? "critical" : r.priority_level === "high" ? "warning" : "pink",
        isSimulated: r.is_simulated,
      });
    }

    for (const c of centres) {
      items.push({
        id: c.id,
        lat: c.latitude,
        lng: c.longitude,
        title: c.name,
        subtitle: `${c.centre_type.replaceAll("_", " ")} · ${c.operational_status}`,
        color: "purple",
        isSimulated: c.is_simulated,
      });
    }

    for (const v of vehicles) {
      if (v.current_lat == null || v.current_lng == null) continue;
      items.push({
        id: v.id,
        lat: v.current_lat,
        lng: v.current_lng,
        title: v.registration_number,
        subtitle: `${v.vehicle_type} · ${v.tracking_mode}`,
        color: "blue",
        isSimulated: v.is_simulated,
      });
    }

    return items;
  }, [filteredRequests, centres, vehicles]);

  const mapCircles = useMemo(
    () =>
      alerts
        .filter((a) => a.latitude != null && a.longitude != null && a.status !== "resolved")
        .map((a) => ({
          id: a.id,
          lat: a.latitude!,
          lng: a.longitude!,
          radiusMeters: (a.radius_km ?? 5) * 1000,
          color: a.severity === "critical" ? "#B91C1C" : "#B45309",
          label: `${a.title} (${a.source_attribution})`,
        })),
    [alerts]
  );

  async function generateSituationBrief() {
    setRunningBrief(true);
    try {
      const res = await fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoMode: isDemoMode }),
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setAiBrief(data.result.situationSummary);
      }
    } finally {
      setRunningBrief(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold text-[#292235]">
              Emergency Command Dashboard
            </h1>
            {isDemoMode && <Badge variant="simulated">SIMULATED DEMO</Badge>}
          </div>
          <p className="text-sm text-[#665B72]">
            Coordinated disaster overview, priority queue, supply-demand balance, and risk monitoring.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={generateSituationBrief} disabled={runningBrief}>
            <Bot className="h-4 w-4" />
            {runningBrief ? "Running Swarm..." : "Refresh AI Situation Summary"}
          </Button>
          <Button asChild>
            <Link href="/ai-control">Open AI Control Centre</Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Active Disasters", value: metrics.activeDisasters, icon: ShieldAlert, tone: "critical" },
          { label: "Critical Requests", value: metrics.critical, icon: AlertTriangle, tone: "critical" },
          { label: "Pending Triage", value: metrics.pending, icon: Clock, tone: "warning" },
          { label: "Available Stock", value: metrics.totalAvailableUnits, icon: Boxes, tone: "default" },
          { label: "Active Vehicles", value: metrics.activeVehicles, icon: Truck, tone: "default" },
          { label: "Risk Alerts", value: metrics.activeAlerts, icon: Activity, tone: "warning" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#665B72]">{kpi.label}</p>
                  <p className="text-2xl font-bold text-[#292235] mt-1">{kpi.value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE1FF] text-[#6F45A8]">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Secondary operational metrics */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Card className="bg-[#FFF8FC]">
          <CardContent className="p-4 flex items-center gap-3">
            <Building2 className="h-5 w-5 text-[#6F45A8]" />
            <div>
              <p className="text-xs text-[#665B72]">Operational Centres</p>
              <p className="text-lg font-bold">{metrics.operationalCentres} / {centres.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#FFF8FC]">
          <CardContent className="p-4 flex items-center gap-3">
            <Users className="h-5 w-5 text-[#6F45A8]" />
            <div>
              <p className="text-xs text-[#665B72]">Available Volunteers</p>
              <p className="text-lg font-bold">{metrics.availableVolunteers}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#FFF8FC]">
          <CardContent className="p-4 flex items-center gap-3">
            <Truck className="h-5 w-5 text-[#146C43]" />
            <div>
              <p className="text-xs text-[#665B72]">Deliveries In Transit</p>
              <p className="text-lg font-bold">{metrics.inProgressDeliveries}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#FFF8FC]">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-[#B45309]" />
            <div>
              <p className="text-xs text-[#665B72]">Shortages / Delayed</p>
              <p className="text-lg font-bold">{metrics.shortages} / {metrics.delayedDeliveries}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Situation Summary */}
      {aiBrief && (
        <Card className="border-[#DCC8FA] bg-gradient-to-r from-[#EDE1FF]/50 to-[#FCEAF3]/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#6F45A8]" />
              AI Disaster Intelligence Situation Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#292235] leading-relaxed">{aiBrief}</p>
          </CardContent>
        </Card>
      )}

      {/* Map + Analytics */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Geographic Request & Supply Map</CardTitle>
            <CardDescription>
              Purple = Relief Centres · Red/Amber = Critical/High Requests · Blue = Vehicles · Shaded Circles = Risk Zones
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LeafletMap
              center={[16.85, 82.1]}
              zoom={9}
              markers={mapMarkers}
              circles={mapCircles}
              heightClassName="h-[360px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Supply vs. Demand Balance</CardTitle>
            <CardDescription>
              Available relief units compared against open requested quantities
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[360px]">
            {chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#665B72]">
                No supply or request records yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EADCF5" />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: "#665B72" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#665B72" }} />
                  <Tooltip />
                  <Bar dataKey="available" name="Available Units" fill="#6F45A8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="requested" name="Requested Units" fill="#F472B6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters & Priority Request Queue */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Prioritized Emergency Requests</CardTitle>
              <CardDescription>
                Ranked by transparent rule-based urgency score and vulnerability factors
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, landmark..."
                className="w-48"
              />
              <NativeSelect
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-36"
                aria-label="Filter by priority"
              >
                <option value="all">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </NativeSelect>
              <NativeSelect
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-40"
                aria-label="Filter by status"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="prioritized">Prioritized</option>
                <option value="supplies_reserved">Supplies Reserved</option>
                <option value="dispatched">Dispatched</option>
                <option value="in_transit">In Transit</option>
              </NativeSelect>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#665B72]">
              No matching emergency requests found.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#EADCF5] bg-[#FFF8FC] p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#452568]">
                        {req.tracking_code}
                      </span>
                      <Badge
                        variant={
                          req.priority_level === "critical"
                            ? "critical"
                            : req.priority_level === "high"
                              ? "warning"
                              : "default"
                        }
                      >
                        {req.priority_level.toUpperCase()} ({req.urgency_score}/100)
                      </Badge>
                      <Badge variant="blush">
                        {req.status.replaceAll("_", " ")}
                      </Badge>
                      {req.is_simulated && (
                        <Badge variant="simulated">SIMULATED</Badge>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#292235]">
                      {req.category.replaceAll("_", " ")} · {req.quantity_requested} {req.unit} ·{" "}
                      {req.affected_people} people
                    </p>
                    <p className="text-xs text-[#665B72]">
                      {req.address_or_landmark} — {req.assistance_details}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-[#665B72]">
                      {formatRelativeTime(req.created_at)}
                    </span>
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/inventory?request=${req.id}`}>Allocate Stock</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
