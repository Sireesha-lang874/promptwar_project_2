import { getOsrmBaseUrl } from "@/lib/env";
import { haversineKm } from "@/lib/utils";
import type { RiskAlert, SeverityLevel } from "@/types/database";

export interface RouteHazardHit {
  alertId: string;
  title: string;
  severity: SeverityLevel;
  source: string;
  distanceKm: number;
}

export interface RoutePlanResult {
  geometry: Array<[number, number]>;
  distanceKm: number;
  etaMinutes: number;
  routeSource: string;
  routeConfidence: "verified" | "caution" | "unverified" | "high_risk";
  hazards: RouteHazardHit[];
  safetyNotice: string;
  requiresDispatcherApproval: boolean;
  lastUpdated: string;
}

export async function planIntelligentRoute(params: {
  origin: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  waypoints?: Array<{ lat: number; lng: number; label?: string }>;
  activeAlerts: RiskAlert[];
}): Promise<RoutePlanResult> {
  const points = [
    params.origin,
    ...(params.waypoints ?? []),
    params.destination,
  ];
  const coordString = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const osrmBase = getOsrmBaseUrl();

  let geometry: Array<[number, number]> = points.map((p) => [p.lat, p.lng]);
  let distanceKm = 0;
  let etaMinutes = 0;
  let routeSource = "Haversine Straight-Line Fallback (OSRM unreachable)";

  for (let i = 0; i < points.length - 1; i++) {
    distanceKm += haversineKm(
      points[i].lat,
      points[i].lng,
      points[i + 1].lat,
      points[i + 1].lng
    );
  }
  etaMinutes = Math.max(5, Math.round((distanceKm / 35) * 60));

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `${osrmBase}/route/v1/driving/${coordString}?overview=full&geometries=geojson`,
      { signal: controller.signal, cache: "no-store" }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route && route.geometry?.coordinates?.length) {
        geometry = route.geometry.coordinates.map(
          ([lng, lat]: [number, number]) => [lat, lng]
        );
        distanceKm = Number((route.distance / 1000).toFixed(2));
        etaMinutes = Math.max(1, Math.round(route.duration / 60));
        routeSource = `OSRM (${osrmBase})`;
      }
    }
  } catch {
    // Keep straight-line fallback and explicitly mark source
  }

  // Deterministic hazard check along sampled route coordinates
  const hazards: RouteHazardHit[] = [];
  const sampleStep = Math.max(1, Math.floor(geometry.length / 20));

  for (const alert of params.activeAlerts) {
    if (alert.status === "resolved") continue;
    if (alert.latitude == null || alert.longitude == null) continue;
    const radiusKm = alert.radius_km ?? 4;

    let minDist = Infinity;
    for (let i = 0; i < geometry.length; i += sampleStep) {
      const [lat, lng] = geometry[i];
      const d = haversineKm(lat, lng, alert.latitude, alert.longitude);
      if (d < minDist) minDist = d;
    }

    if (minDist <= radiusKm) {
      hazards.push({
        alertId: alert.id,
        title: alert.title,
        severity: alert.severity,
        source: alert.source_attribution,
        distanceKm: Number(minDist.toFixed(2)),
      });
    }
  }

  const hasCriticalOrHighHazard = hazards.some(
    (h) => h.severity === "critical" || h.severity === "high"
  );
  const hasRealAlertsFeed = params.activeAlerts.some((a) => !a.is_simulated);

  let routeConfidence: RoutePlanResult["routeConfidence"] = "unverified";
  let safetyNotice =
    "Route safety is UNVERIFIED: no authoritative live municipal road-closure feed is connected. Confirm local conditions before dispatch.";

  if (hasCriticalOrHighHazard) {
    routeConfidence = "high_risk";
    safetyNotice =
      "HIGH RISK ROUTE: Active hazard or road closure intersects this corridor. Dispatcher approval is mandatory before dispatch.";
  } else if (hazards.length > 0) {
    routeConfidence = "caution";
    safetyNotice =
      "CAUTION: Moderate hazard alerts exist near this route corridor. Monitor driver check-ins closely.";
  } else if (hasRealAlertsFeed && routeSource.startsWith("OSRM")) {
    routeConfidence = "verified";
    safetyNotice =
      "Route evaluated against active incident alerts with no overlapping hazard zones reported.";
  }

  return {
    geometry,
    distanceKm: Number(distanceKm.toFixed(2)),
    etaMinutes,
    routeSource,
    routeConfidence,
    hazards,
    safetyNotice,
    requiresDispatcherApproval: routeConfidence === "high_risk",
    lastUpdated: new Date().toISOString(),
  };
}
