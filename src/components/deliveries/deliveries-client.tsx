"use client";

import React, { useState } from "react";
import { CheckCircle2, Navigation, RefreshCw } from "lucide-react";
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
import { DEMO_DELIVERIES } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { Delivery, DeliveryLifecycleStatus } from "@/types/database";

export function DeliveriesClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="End-to-End Delivery Lifecycle Tracking"
    >
      {({ isDemoMode }) => <DeliveriesInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function DeliveriesInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const [deliveries, setDeliveries] = useState<Delivery[]>(
    isDemoMode ? DEMO_DELIVERIES : snapshot.deliveries
  );

  async function transitionDelivery(id: string, nextStatus: DeliveryLifecycleStatus) {
    if (isDemoMode) {
      setDeliveries((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status: nextStatus } : d))
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("deliveries")
      .update({
        status: nextStatus,
        delivered_at: nextStatus === "delivered" ? new Date().toISOString() : undefined,
        confirmed_at:
          nextStatus === "delivery_confirmed" ? new Date().toISOString() : undefined,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (data) {
      setDeliveries((prev) =>
        prev.map((d) => (d.id === id ? (data as Delivery) : d))
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Delivery Lifecycle Tracking
        </h1>
        <p className="text-sm text-[#665B72]">
          Tracks every stage from reserved supplies and dispatch approval through transit, delivery confirmation, or adaptive replanning.
        </p>
      </div>

      {deliveries.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#665B72]">
            No active or historical deliveries recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {deliveries.map((del) => (
            <Card key={del.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-mono text-lg flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-[#6F45A8]" />
                    {del.delivery_code}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {del.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
                    <Badge
                      variant={
                        del.route_confidence === "verified"
                          ? "success"
                          : del.route_confidence === "high_risk"
                            ? "critical"
                            : "warning"
                      }
                    >
                      Route: {del.route_confidence.toUpperCase()}
                    </Badge>
                    <Badge variant="default">
                      {del.status.replaceAll("_", " ").toUpperCase()}
                    </Badge>
                  </div>
                </div>
                <CardDescription>
                  {del.distance_km ?? "?"} km · ETA {del.eta_minutes ?? "?"} mins · Source:{" "}
                  {del.route_source}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-[#665B72] space-y-1">
                  {del.stops.map((s, idx) => (
                    <div key={idx}>
                      Stop {idx + 1}: <strong className="text-[#292235]">{s.label}</strong>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => transitionDelivery(del.id, "delivered")}
                  >
                    Mark Delivered
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    onClick={() => transitionDelivery(del.id, "delivery_confirmed")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Delivery
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => transitionDelivery(del.id, "replanning")}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Trigger Replanning
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
