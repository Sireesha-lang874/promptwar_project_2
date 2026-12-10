"use client";

import React, { useState } from "react";
import { Navigation, Plus, Radio, Truck, Wrench } from "lucide-react";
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
import { DEMO_CENTRES, DEMO_VEHICLES } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { Vehicle, VehicleType } from "@/types/database";

export function FleetClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Fleet Management & Vehicle Tracking"
    >
      {({ isDemoMode }) => <FleetInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function FleetInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const initialVehicles = isDemoMode ? DEMO_VEHICLES : snapshot.vehicles;
  const centres = isDemoMode ? DEMO_CENTRES : snapshot.centres;

  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [regNumber, setRegNumber] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("relief_truck");
  const [capacityKg, setCapacityKg] = useState(1500);
  const [capacityUnits, setCapacityUnits] = useState(100);
  const [homeCentreId, setHomeCentreId] = useState(centres[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleRegisterVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setStatusMsg(
        "Simulated Demo Mode: Vehicle registration is disabled until connected to live Supabase."
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const homeCentre = centres.find((c) => c.id === homeCentreId);
      const { data, error } = await supabase
        .from("vehicles")
        .insert({
          registration_number: regNumber.trim().toUpperCase(),
          vehicle_type: vehicleType,
          capacity_kg: Number(capacityKg),
          capacity_units: Number(capacityUnits),
          home_centre_id: homeCentreId || null,
          current_lat: homeCentre?.latitude ?? null,
          current_lng: homeCentre?.longitude ?? null,
          tracking_mode: "untracked",
        })
        .select("*")
        .single();
      if (error) {
        setStatusMsg(`Error: ${error.message}`);
      } else if (data) {
        setVehicles((prev) => [...prev, data as Vehicle]);
        setRegNumber("");
        setStatusMsg(`Vehicle ${data.registration_number} registered.`);
      }
    } finally {
      setSaving(false);
    }
  }

  function advanceSimulatedTelemetry() {
    if (!isDemoMode) return;
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.availability !== "in_transit" || v.current_lat == null || v.current_lng == null) {
          return v;
        }
        const nextLat =
          v.destination_lat != null
            ? v.current_lat + (v.destination_lat - v.current_lat) * 0.25
            : v.current_lat;
        const nextLng =
          v.destination_lng != null
            ? v.current_lng + (v.destination_lng - v.current_lng) * 0.25
            : v.current_lng;
        return {
          ...v,
          current_lat: Number(nextLat.toFixed(5)),
          current_lng: Number(nextLng.toFixed(5)),
          tracking_mode: "simulated_demo",
          last_location_at: new Date().toISOString(),
        };
      })
    );
  }

  const markers = vehicles
    .filter((v) => v.current_lat != null && v.current_lng != null)
    .map((v) => ({
      id: v.id,
      lat: v.current_lat!,
      lng: v.current_lng!,
      title: v.registration_number,
      subtitle: `${v.vehicle_type} · ${v.availability} (${v.tracking_mode})`,
      color: (v.availability === "in_transit" ? "blue" : "success") as "blue" | "success",
      isSimulated: v.tracking_mode === "simulated_demo" || v.is_simulated,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#292235]">
            Vehicle Management & Fleet Tracking
          </h1>
          <p className="text-sm text-[#665B72]">
            Real GPS telemetry requires connected hardware or driver check-in;
            demo movement is visibly labelled as simulation.
          </p>
        </div>
        {isDemoMode && (
          <Button type="button" variant="blush" onClick={advanceSimulatedTelemetry}>
            <Navigation className="h-4 w-4" />
            Step Simulated Movement (Demo)
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Live & Simulated Fleet Positions</CardTitle>
            <CardDescription>
              Each marker displays its exact tracking source and last update timestamp
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LeafletMap
              center={[16.82, 82.12]}
              zoom={9}
              markers={markers}
              heightClassName="h-[340px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#6F45A8]" />
              Register Fleet Vehicle
            </CardTitle>
            <CardDescription>
              Add ambulances, 4x4s, boats, drones, or relief trucks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterVehicle} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Registration Number</label>
                <Input
                  required
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder="AP05-TRK-204"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Vehicle Type</label>
                <NativeSelect
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                >
                  <option value="relief_truck">Relief Truck</option>
                  <option value="utility_4x4">Utility 4x4</option>
                  <option value="ambulance">Ambulance</option>
                  <option value="van">Cargo Van</option>
                  <option value="boat">Rescue / Supply Boat</option>
                  <option value="motorcycle">Motorcycle Courier</option>
                  <option value="drone">Medical Drone</option>
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Capacity (kg)</label>
                  <Input
                    type="number"
                    min={10}
                    value={capacityKg}
                    onChange={(e) => setCapacityKg(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Capacity (units)</label>
                  <Input
                    type="number"
                    min={1}
                    value={capacityUnits}
                    onChange={(e) => setCapacityUnits(Number(e.target.value))}
                  />
                </div>
              </div>
              {centres.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Home Relief Centre</label>
                  <NativeSelect
                    value={homeCentreId}
                    onChange={(e) => setHomeCentreId(e.target.value)}
                  >
                    {centres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
              {statusMsg && (
                <p className="text-xs font-medium text-[#452568]">{statusMsg}</p>
              )}
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Registering..." : "Register Vehicle"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Fleet Table Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => (
          <Card key={v.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-mono flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[#6F45A8]" />
                  {v.registration_number}
                </CardTitle>
                <Badge
                  variant={
                    v.availability === "available"
                      ? "success"
                      : v.availability === "in_transit"
                        ? "default"
                        : "warning"
                  }
                >
                  {v.availability.replaceAll("_", " ")}
                </Badge>
              </div>
              <CardDescription>
                {v.vehicle_type.replaceAll("_", " ")} · {v.capacity_kg} kg / {v.capacity_units} units
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-[#665B72]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Radio className="h-3.5 w-3.5 text-[#6F45A8]" />
                  Tracking:
                </span>
                {v.tracking_mode === "simulated_demo" ? (
                  <Badge variant="simulated">SIMULATED DEMO</Badge>
                ) : (
                  <span className="font-semibold text-[#292235]">
                    {v.tracking_mode.replaceAll("_", " ")}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Wrench className="h-3.5 w-3.5" />
                  Maintenance:
                </span>
                <span className="font-medium text-[#292235]">
                  {v.maintenance_status.replaceAll("_", " ")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Position Update:</span>
                <span>{formatRelativeTime(v.last_location_at)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
