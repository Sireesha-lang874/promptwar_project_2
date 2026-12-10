"use client";

import React, { useState } from "react";
import { Building2, Plus } from "lucide-react";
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
import { DEMO_CENTRES } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { CentreType, ReliefCentre } from "@/types/database";

export function CentresClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Relief Centre & Shelter Management"
    >
      {({ isDemoMode }) => <CentresInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function CentresInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const [centres, setCentres] = useState<ReliefCentre[]>(
    isDemoMode ? DEMO_CENTRES : snapshot.centres
  );
  const [name, setName] = useState("");
  const [centreType, setCentreType] = useState<CentreType>("distribution_centre");
  const [address, setAddress] = useState("");
  const [region, setRegion] = useState("");
  const [shelterCapacity, setShelterCapacity] = useState(200);
  const [supplyCapacity, setSupplyCapacity] = useState(1500);
  const [latitude, setLatitude] = useState(16.95);
  const [longitude, setLongitude] = useState(82.22);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleRegisterCentre(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setFeedback("Simulated Demo Mode: Connect live Supabase to register centres.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("relief_centres")
      .insert({
        name: name.trim(),
        centre_type: centreType,
        address: address.trim(),
        region: region.trim(),
        shelter_capacity: Number(shelterCapacity),
        supply_capacity: Number(supplyCapacity),
        latitude: Number(latitude),
        longitude: Number(longitude),
      })
      .select("*")
      .single();

    if (error) {
      setFeedback(`Error: ${error.message}`);
      return;
    }
    if (data) {
      setCentres((prev) => [...prev, data as ReliefCentre]);
      setName("");
      setAddress("");
      setFeedback(`Registered ${data.name}.`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Relief Centre & Shelter Network
        </h1>
        <p className="text-sm text-[#665B72]">
          Warehouses, distribution centres, shelters, medical triage points, and community relief hubs.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Registered Relief Centres Map</CardTitle>
          </CardHeader>
          <CardContent>
            <LeafletMap
              center={[16.82, 82.08]}
              zoom={9}
              markers={centres.map((c) => ({
                id: c.id,
                lat: c.latitude,
                lng: c.longitude,
                title: c.name,
                subtitle: `${c.centre_type.replaceAll("_", " ")} · ${c.operational_status}`,
                color: c.operational_status === "operational" ? "purple" : "warning",
                isSimulated: c.is_simulated,
              }))}
              heightClassName="h-[340px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-4 w-4 text-[#6F45A8]" />
              Register Relief Centre
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterCentre} className="space-y-3">
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Centre Name"
              />
              <NativeSelect
                value={centreType}
                onChange={(e) => setCentreType(e.target.value as CentreType)}
              >
                <option value="warehouse">Warehouse</option>
                <option value="distribution_centre">Distribution Centre</option>
                <option value="shelter">Emergency Shelter</option>
                <option value="medical_centre">Medical Centre</option>
                <option value="community_relief_point">Community Relief Point</option>
              </NativeSelect>
              <Input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full address"
              />
              <Input
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="District / Region"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">Shelter Capacity</label>
                  <Input
                    type="number"
                    min={0}
                    value={shelterCapacity}
                    onChange={(e) => setShelterCapacity(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Supply Capacity</label>
                  <Input
                    type="number"
                    min={0}
                    value={supplyCapacity}
                    onChange={(e) => setSupplyCapacity(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Latitude</label>
                  <Input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Longitude</label>
                  <Input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(Number(e.target.value))}
                  />
                </div>
              </div>
              {feedback && <p className="text-xs text-[#452568]">{feedback}</p>}
              <Button type="submit" className="w-full">
                Register Centre
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {centres.map((c) => {
          const pct =
            c.shelter_capacity > 0
              ? Math.min(100, Math.round((c.current_occupancy / c.shelter_capacity) * 100))
              : 0;
          return (
            <Card key={c.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#6F45A8]" />
                    {c.name}
                  </CardTitle>
                  <Badge
                    variant={
                      c.operational_status === "operational" ? "success" : "warning"
                    }
                  >
                    {c.operational_status}
                  </Badge>
                </div>
                <CardDescription>
                  {c.centre_type.replaceAll("_", " ")} · {c.region}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[#665B72]">
                <p>{c.address}</p>
                {c.shelter_capacity > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Shelter Occupancy</span>
                      <strong>
                        {c.current_occupancy} / {c.shelter_capacity} ({pct}%)
                      </strong>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EDE1FF]">
                      <div
                        className="h-2 rounded-full bg-[#6F45A8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
                {c.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
