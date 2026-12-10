import { haversineKm } from "@/lib/utils";
import type {
  Disaster,
  EmergencyRequest,
  InventoryItem,
  PriorityExplanation,
  PriorityLevel,
  ReliefCentre,
  RequestCategory,
  RiskAlert,
  Vehicle,
} from "@/types/database";

const CATEGORY_BASE_POINTS: Record<RequestCategory, number> = {
  medical_assistance: 38,
  medicines: 34,
  drinking_water: 30,
  elderly_assistance: 28,
  childcare_essentials: 27,
  shelter: 26,
  food: 24,
  hygiene_supplies: 18,
  other: 16,
};

const VULNERABILITY_POINTS: Record<string, number> = {
  trapped: 25,
  chronic_illness: 16,
  infant: 14,
  pregnant: 14,
  elderly: 12,
  disability: 12,
};

export function scoreEmergencyRequest(
  req: Pick<
    EmergencyRequest,
    | "category"
    | "affected_people"
    | "vulnerability_flags"
    | "latitude"
    | "longitude"
    | "no_longer_needed"
  >,
  disasters: Disaster[] = [],
  existingRequests: EmergencyRequest[] = []
): {
  urgencyScore: number;
  priorityLevel: PriorityLevel;
  explanation: PriorityExplanation;
  possibleDuplicateId: string | null;
} {
  if (req.no_longer_needed) {
    return {
      urgencyScore: 0,
      priorityLevel: "low",
      explanation: {
        rule_score: 0,
        factors: [
          {
            label: "Resolved by Citizen",
            points: 0,
            reason: "Marked as assistance no longer needed.",
          },
        ],
      },
      possibleDuplicateId: null,
    };
  }

  const factors: PriorityExplanation["factors"] = [];
  const base = CATEGORY_BASE_POINTS[req.category] ?? 16;
  factors.push({
    label: "Category Severity",
    points: base,
    reason: `Base urgency weight for ${req.category.replaceAll("_", " ")}`,
  });

  let vulnPoints = 0;
  for (const flag of req.vulnerability_flags ?? []) {
    const pts = VULNERABILITY_POINTS[flag] ?? 6;
    vulnPoints += pts;
  }
  vulnPoints = Math.min(35, vulnPoints);
  if (vulnPoints > 0) {
    factors.push({
      label: "Vulnerability Indicators",
      points: vulnPoints,
      reason: `Active flags: ${(req.vulnerability_flags ?? []).join(", ")}`,
    });
  }

  const groupPoints = Math.min(20, Math.round(Math.log2(Math.max(1, req.affected_people)) * 4.5));
  factors.push({
    label: "Affected People",
    points: groupPoints,
    reason: `${req.affected_people} person(s) impacted`,
  });

  let hazardProximityPoints = 0;
  if (req.latitude != null && req.longitude != null) {
    for (const d of disasters) {
      if (d.status === "resolved") continue;
      const dist = haversineKm(req.latitude, req.longitude, d.latitude, d.longitude);
      if (dist <= (d.radius_km || 25)) {
        hazardProximityPoints = d.severity === "critical" ? 12 : 8;
        factors.push({
          label: "Active Disaster Zone",
          points: hazardProximityPoints,
          reason: `Located ${dist.toFixed(1)} km from ${d.title}`,
        });
        break;
      }
    }
  }

  let possibleDuplicateId: string | null = null;
  let duplicateWarning: string | null = null;
  if (req.latitude != null && req.longitude != null) {
    for (const other of existingRequests) {
      if (other.no_longer_needed || other.status === "cancelled") continue;
      if (other.category !== req.category) continue;
      if (other.latitude == null || other.longitude == null) continue;
      const dist = haversineKm(req.latitude, req.longitude, other.latitude, other.longitude);
      if (dist <= 0.35) {
        possibleDuplicateId = other.id;
        duplicateWarning = `Potential duplicate of ${other.tracking_code} (${Math.round(dist * 1000)}m away, same category)`;
        break;
      }
    }
  }

  const total = Math.min(100, base + vulnPoints + groupPoints + hazardProximityPoints);
  let priorityLevel: PriorityLevel = "low";
  if (total >= 80) priorityLevel = "critical";
  else if (total >= 60) priorityLevel = "high";
  else if (total >= 35) priorityLevel = "medium";

  return {
    urgencyScore: total,
    priorityLevel,
    explanation: {
      rule_score: total,
      factors,
      duplicate_warning: duplicateWarning,
    },
    possibleDuplicateId,
  };
}

export function matchCategoryToInventory(category: RequestCategory): string[] {
  switch (category) {
    case "food":
      return ["food"];
    case "drinking_water":
      return ["water"];
    case "medical_assistance":
    case "medicines":
      return ["medicines"];
    case "hygiene_supplies":
      return ["hygiene_kits"];
    case "shelter":
      return ["shelter_materials", "blankets"];
    default:
      return ["other", "food", "water"];
  }
}

export function recommendAllocations(params: {
  requests: EmergencyRequest[];
  inventory: InventoryItem[];
  centres: ReliefCentre[];
  vehicles: Vehicle[];
  alerts: RiskAlert[];
}) {
  const centreMap = new Map(params.centres.map((c) => [c.id, c]));
  const openRequests = params.requests
    .filter(
      (r) =>
        !r.no_longer_needed &&
        ["submitted", "verified", "prioritized", "replanning", "awaiting_verification"].includes(
          r.status
        )
    )
    .sort((a, b) => b.urgency_score - a.urgency_score);

  // Track simulated remaining available stock across recommendations
  const availableByItemId = new Map<string, number>();
  for (const item of params.inventory) {
    availableByItemId.set(item.id, Math.max(0, item.quantity - item.reserved_quantity));
  }

  const recommendations: Array<{
    requestId: string;
    trackingCode: string;
    centreId: string;
    centreName: string;
    inventoryItemId: string;
    itemName: string;
    quantityRecommended: number;
    distanceKm: number | null;
    fairnessScore: number;
    recommendedVehicleId: string | null;
    recommendedVehicleReg: string | null;
    rationale: string;
  }> = [];

  const shortages: Array<{
    requestId: string;
    trackingCode: string;
    category: RequestCategory;
    requestedQty: number;
    shortfallQty: number;
  }> = [];

  for (const req of openRequests) {
    const allowedInvCategories = matchCategoryToInventory(req.category);
    const candidates = params.inventory
      .filter((item) => {
        const avail = availableByItemId.get(item.id) ?? 0;
        const centre = centreMap.get(item.centre_id);
        return (
          avail > 0 &&
          allowedInvCategories.includes(item.category) &&
          centre?.operational_status !== "offline"
        );
      })
      .map((item) => {
        const centre = centreMap.get(item.centre_id);
        const dist =
          req.latitude != null && req.longitude != null && centre
            ? haversineKm(req.latitude, req.longitude, centre.latitude, centre.longitude)
            : null;
        return { item, centre, dist };
      })
      .sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999));

    if (candidates.length === 0) {
      shortages.push({
        requestId: req.id,
        trackingCode: req.tracking_code,
        category: req.category,
        requestedQty: req.quantity_requested,
        shortfallQty: req.quantity_requested,
      });
      continue;
    }

    const best = candidates[0];
    const avail = availableByItemId.get(best.item.id) ?? 0;
    const qtyToAllocate = Math.min(avail, req.quantity_requested);
    availableByItemId.set(best.item.id, avail - qtyToAllocate);

    const healthyVehicle = params.vehicles.find(
      (v) =>
        v.availability === "available" &&
        v.maintenance_status !== "out_of_service" &&
        v.maintenance_status !== "in_maintenance" &&
        v.capacity_units >= qtyToAllocate
    );

    const fairnessScore = best.dist != null ? Number(Math.max(0.5, 1 - best.dist / 120).toFixed(2)) : 0.75;

    recommendations.push({
      requestId: req.id,
      trackingCode: req.tracking_code,
      centreId: best.item.centre_id,
      centreName: best.centre?.name ?? "Relief Centre",
      inventoryItemId: best.item.id,
      itemName: best.item.item_name,
      quantityRecommended: qtyToAllocate,
      distanceKm: best.dist != null ? Number(best.dist.toFixed(1)) : null,
      fairnessScore,
      recommendedVehicleId: healthyVehicle?.id ?? null,
      recommendedVehicleReg: healthyVehicle?.registration_number ?? null,
      rationale: `Urgency ${req.urgency_score}/100 (${req.priority_level}). Matched closest stocked hub (${best.centre?.name ?? "Centre"}) with ${avail} ${best.item.unit} available.`,
    });

    if (qtyToAllocate < req.quantity_requested) {
      shortages.push({
        requestId: req.id,
        trackingCode: req.tracking_code,
        category: req.category,
        requestedQty: req.quantity_requested,
        shortfallQty: req.quantity_requested - qtyToAllocate,
      });
    }
  }

  return { recommendations, shortages };
}
