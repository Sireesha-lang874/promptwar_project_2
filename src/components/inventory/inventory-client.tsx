"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Boxes, CheckCircle2, Plus, Scale } from "lucide-react";
import { OperationalGuard } from "@/components/layout/operational-guard";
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
import { recommendAllocations } from "@/lib/agents/deterministic-rules";
import {
  DEMO_ALERTS,
  DEMO_CENTRES,
  DEMO_INVENTORY,
  DEMO_REQUESTS,
  DEMO_VEHICLES,
} from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { InventoryCategory, InventoryItem } from "@/types/database";

export function InventoryClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Supply, Inventory & Resource Allocation"
    >
      {({ isDemoMode }) => <InventoryInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function InventoryInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const centres = isDemoMode ? DEMO_CENTRES : snapshot.centres;
  const requests = isDemoMode ? DEMO_REQUESTS : snapshot.requests;
  const vehicles = isDemoMode ? DEMO_VEHICLES : snapshot.vehicles;
  const alerts = isDemoMode ? DEMO_ALERTS : snapshot.alerts;

  const [inventory, setInventory] = useState<InventoryItem[]>(
    isDemoMode ? DEMO_INVENTORY : snapshot.inventory
  );
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<InventoryCategory>("food");
  const [quantity, setQuantity] = useState(50);
  const [unit, setUnit] = useState("packs");
  const [centreId, setCentreId] = useState(centres[0]?.id ?? "");
  const [expiryDate, setExpiryDate] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [reservingId, setReservingId] = useState<string | null>(null);

  const centreMap = useMemo(
    () => new Map(centres.map((c) => [c.id, c])),
    [centres]
  );

  const allocationPreview = useMemo(
    () =>
      recommendAllocations({
        requests,
        inventory,
        centres,
        vehicles,
        alerts,
      }),
    [requests, inventory, centres, vehicles, alerts]
  );

  async function handleStockIn(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setActionMsg("Simulated Demo Mode: Connect live Supabase to persist stock updates.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setActionMsg(null);

    const { data, error } = await supabase
      .from("inventory_items")
      .insert({
        centre_id: centreId,
        item_name: itemName.trim(),
        category,
        quantity: Number(quantity),
        unit,
        expiry_date: expiryDate || null,
      })
      .select("*")
      .single();

    if (error) {
      setActionMsg(`Stock-in failed: ${error.message}`);
      return;
    }

    if (data) {
      setInventory((prev) => [...prev, data as InventoryItem]);
      setItemName("");
      setActionMsg(`Added ${data.quantity} ${data.unit} of ${data.item_name}.`);
    }
  }

  async function handleApproveReservation(rec: (typeof allocationPreview.recommendations)[number]) {
    if (isDemoMode) {
      setActionMsg(
        `Demo Preview: Would atomically reserve ${rec.quantityRecommended} units of ${rec.itemName} for ${rec.trackingCode}.`
      );
      return;
    }
    setReservingId(rec.requestId);
    setActionMsg(null);
    try {
      const res = await fetch("/api/inventory/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryItemId: rec.inventoryItemId,
          requestId: rec.requestId,
          centreId: rec.centreId,
          quantity: rec.quantityRecommended,
          rationale: rec.rationale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionMsg(`Reservation blocked: ${data.error}`);
        return;
      }
      setInventory((prev) =>
        prev.map((item) =>
          item.id === rec.inventoryItemId
            ? { ...item, reserved_quantity: item.reserved_quantity + rec.quantityRecommended }
            : item
        )
      );
      setActionMsg(`Reserved ${rec.quantityRecommended} units for ${rec.trackingCode}.`);
    } finally {
      setReservingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Supply Inventory & Intelligent Resource Allocation
        </h1>
        <p className="text-sm text-[#665B72]">
          Transactional stock reservations prevent negative inventory and duplicate dispatches.
        </p>
      </div>

      {actionMsg && (
        <div
          role="status"
          className="rounded-xl border border-[#DCC8FA] bg-[#EDE1FF]/60 p-3 text-sm text-[#452568] font-medium"
        >
          {actionMsg}
        </div>
      )}

      {/* Allocation Engine & Fairness Monitor */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#6F45A8]" />
                Explainable Allocation Recommendations
              </CardTitle>
              <CardDescription>
                Fairness-aware matching sorted by urgency score, vulnerability, and distance
              </CardDescription>
            </div>
            <Badge variant="default">
              {allocationPreview.recommendations.length} Proposals ·{" "}
              {allocationPreview.shortages.length} Shortfalls
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {allocationPreview.recommendations.length === 0 ? (
            <p className="text-sm text-[#665B72]">No open requests awaiting allocation.</p>
          ) : (
            allocationPreview.recommendations.map((rec) => (
              <div
                key={rec.requestId}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#EADCF5] bg-[#FFF8FC] p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#452568]">
                      {rec.trackingCode}
                    </span>
                    <Badge variant="default">Fairness: {rec.fairnessScore}</Badge>
                    {rec.distanceKm != null && (
                      <Badge variant="blush">{rec.distanceKm} km</Badge>
                    )}
                    {rec.recommendedVehicleReg && (
                      <Badge variant="success">Vehicle: {rec.recommendedVehicleReg}</Badge>
                    )}
                  </div>
                  <p className="text-sm font-semibold">
                    Allocate {rec.quantityRecommended} × {rec.itemName} from {rec.centreName}
                  </p>
                  <p className="text-xs text-[#665B72]">{rec.rationale}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={reservingId === rec.requestId}
                  onClick={() => handleApproveReservation(rec)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {reservingId === rec.requestId ? "Locking..." : "Approve & Reserve Stock"}
                </Button>
              </div>
            ))
          )}

          {allocationPreview.shortages.length > 0 && (
            <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7] p-4 space-y-1">
              <p className="text-xs font-bold text-[#9A3412] flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Unmet Supply Shortfalls ({allocationPreview.shortages.length})
              </p>
              {allocationPreview.shortages.map((s) => (
                <p key={s.requestId} className="text-xs text-[#9A3412]">
                  {s.trackingCode}: needs {s.shortfallQty} more {s.category.replaceAll("_", " ")} units — inter-centre replenishment recommended.
                </p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stock Table + Stock-in Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-5 w-5 text-[#6F45A8]" />
              Relief Centre Inventory Ledger
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {inventory.map((item) => {
              const available = Math.max(0, item.quantity - item.reserved_quantity);
              const isLow = available <= item.reorder_threshold;
              const centreName = centreMap.get(item.centre_id)?.name ?? "Centre";
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#EADCF5] bg-white p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#292235]">
                        {item.item_name}
                      </span>
                      {isLow && <Badge variant="warning">Low Stock</Badge>}
                      {item.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
                    </div>
                    <p className="text-xs text-[#665B72]">
                      {centreName} · {item.category.replaceAll("_", " ")}
                      {item.expiry_date ? ` · Expires ${item.expiry_date}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-[#665B72] block">Available</span>
                      <strong className="text-sm text-[#146C43]">
                        {available} {item.unit}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#665B72] block">Reserved</span>
                      <strong className="text-sm text-[#6F45A8]">
                        {item.reserved_quantity}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#665B72] block">Total</span>
                      <strong className="text-sm">{item.quantity}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-4 w-4 text-[#6F45A8]" />
              Stock-In / Donation Entry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStockIn} className="space-y-3">
              {centres.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Relief Centre</label>
                  <NativeSelect
                    value={centreId}
                    onChange={(e) => setCentreId(e.target.value)}
                  >
                    {centres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold">Item Name</label>
                <Input
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Oral Rehydration Salts (ORS)"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Category</label>
                <NativeSelect
                  value={category}
                  onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                >
                  <option value="food">Food</option>
                  <option value="water">Water</option>
                  <option value="medicines">Medicines</option>
                  <option value="hygiene_kits">Hygiene Kits</option>
                  <option value="blankets">Blankets</option>
                  <option value="shelter_materials">Shelter Materials</option>
                  <option value="other">Other</option>
                </NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Quantity</label>
                  <Input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Unit</label>
                  <Input value={unit} onChange={(e) => setUnit(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Expiry Date (Optional)</label>
                <Input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full">
                Record Stock-In
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
