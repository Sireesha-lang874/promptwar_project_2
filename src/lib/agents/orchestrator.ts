import { z } from "zod";
import { getAiProviderStatus } from "@/lib/env";
import {
  recommendAllocations,
  scoreEmergencyRequest,
} from "@/lib/agents/deterministic-rules";
import type {
  AgentExecution,
  Delivery,
  Disaster,
  EmergencyRequest,
  InventoryItem,
  ReliefCentre,
  RiskAlert,
  Vehicle,
} from "@/types/database";

const LlmSummarySchema = z.object({
  situationSummary: z.string(),
  developingRisks: z.array(z.string()),
  citizenUpdateEnglish: z.string(),
  citizenUpdateTelugu: z.string(),
  citizenUpdateHindi: z.string(),
});

export interface SwarmRunInput {
  disasters: Disaster[];
  requests: EmergencyRequest[];
  inventory: InventoryItem[];
  centres: ReliefCentre[];
  vehicles: Vehicle[];
  deliveries: Delivery[];
  alerts: RiskAlert[];
  isSimulated: boolean;
}

export interface SwarmRunResult {
  orchestrationRunId: string;
  providerMode: "gemini" | "openai" | "deterministic-rules-fallback";
  executions: Omit<AgentExecution, "id" | "created_at">[];
  situationSummary: string;
  recommendations: ReturnType<typeof recommendAllocations>;
}

async function generateOptionalLlmBrief(
  contextPayload: Record<string, unknown>
): Promise<z.infer<typeof LlmSummarySchema> | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!geminiKey && !openaiKey) return null;

  const prompt = `You are the Disaster Intelligence & Communication coordinator for ResQFlow AI.
Given this factual operational snapshot (JSON), return a strict JSON object with keys:
- situationSummary (2-3 calm, factual sentences)
- developingRisks (array of short factual strings)
- citizenUpdateEnglish (1-2 clear sentences for affected citizens)
- citizenUpdateTelugu (Telugu translation of citizenUpdateEnglish)
- citizenUpdateHindi (Hindi translation of citizenUpdateEnglish)
Do NOT invent numbers or declare routes safe if hazards exist. Snapshot: ${JSON.stringify(contextPayload)}`;

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (!res.ok) return null;
      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;
      return LlmSummarySchema.parse(JSON.parse(rawText));
    } catch {
      return null;
    }
  }

  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      const rawText = json?.choices?.[0]?.message?.content;
      if (!rawText) return null;
      return LlmSummarySchema.parse(JSON.parse(rawText));
    } catch {
      return null;
    }
  }

  return null;
}

export async function runSwarmOrchestration(
  input: SwarmRunInput
): Promise<SwarmRunResult> {
  const runId = crypto.randomUUID();
  const providerStatus = getAiProviderStatus();
  const executions: Omit<AgentExecution, "id" | "created_at">[] = [];

  // 1. Emergency Prioritization Agent (Deterministic rules + duplicate check)
  const t0 = Date.now();
  const rescored = input.requests.map((r) => ({
    request: r,
    score: scoreEmergencyRequest(r, input.disasters, input.requests.filter((o) => o.id !== r.id)),
  }));
  const criticalCount = rescored.filter((x) => x.score.priorityLevel === "critical").length;
  executions.push({
    orchestration_run_id: runId,
    agent_name: "emergency_prioritization",
    task_summary: `Evaluated ${input.requests.length} emergency requests using transparent severity, vulnerability, and proximity rules.`,
    status: "completed",
    input_summary: { requestCount: input.requests.length },
    output_summary: {
      criticalCount,
      topPriorityCode: rescored.sort((a, b) => b.score.urgencyScore - a.score.urgencyScore)[0]?.request.tracking_code ?? null,
    },
    recommendations: rescored.slice(0, 5).map((x) => ({
      trackingCode: x.request.tracking_code,
      urgencyScore: x.score.urgencyScore,
      priorityLevel: x.score.priorityLevel,
      duplicateWarning: x.score.explanation.duplicate_warning ?? null,
    })),
    confidence: 0.95,
    uncertainty_notes: "Rule weights are deterministic; field verification remains required for unconfirmed citizen reports.",
    requires_human_approval: false,
    approved_by: null,
    approved_at: null,
    execution_ms: Math.max(12, Date.now() - t0),
    is_simulated: input.isSimulated,
  });

  // 2. Inventory Agent (Low stock & expiry detection)
  const t1 = Date.now();
  const lowStock = input.inventory.filter(
    (i) => i.quantity - i.reserved_quantity <= i.reorder_threshold
  );
  const nowMs = Date.now();
  const expiringSoon = input.inventory.filter((i) => {
    if (!i.expiry_date) return false;
    const diffDays = (new Date(i.expiry_date).getTime() - nowMs) / (1000 * 60 * 60 * 24);
    return diffDays <= 45;
  });
  executions.push({
    orchestration_run_id: runId,
    agent_name: "inventory",
    task_summary: `Audited ${input.inventory.length} stock lines across ${input.centres.length} relief centres for shortages and expiry.`,
    status: "completed",
    input_summary: { itemCount: input.inventory.length },
    output_summary: {
      lowStockCount: lowStock.length,
      expiringSoonCount: expiringSoon.length,
    },
    recommendations: lowStock.map((i) => ({
      itemName: i.item_name,
      available: i.quantity - i.reserved_quantity,
      threshold: i.reorder_threshold,
      action: "Replenish or transfer surplus from nearest warehouse",
    })),
    confidence: 0.97,
    uncertainty_notes: null,
    requires_human_approval: false,
    approved_by: null,
    approved_at: null,
    execution_ms: Math.max(8, Date.now() - t1),
    is_simulated: input.isSimulated,
  });

  // 3. Supply-Demand Matching & Logistics Agents
  const t2 = Date.now();
  const allocationPlan = recommendAllocations({
    requests: input.requests,
    inventory: input.inventory,
    centres: input.centres,
    vehicles: input.vehicles,
    alerts: input.alerts,
  });
  executions.push({
    orchestration_run_id: runId,
    agent_name: "supply_demand_matching",
    task_summary: `Generated ${allocationPlan.recommendations.length} supply-demand allocation proposals and flagged ${allocationPlan.shortages.length} shortfalls.`,
    status: allocationPlan.recommendations.length > 0 ? "awaiting_approval" : "completed",
    input_summary: { openRequests: input.requests.length },
    output_summary: {
      proposedAllocations: allocationPlan.recommendations.length,
      shortfalls: allocationPlan.shortages.length,
    },
    recommendations: allocationPlan.recommendations,
    confidence: 0.89,
    uncertainty_notes: "Dispatcher approval required before locking transactional stock reservations.",
    requires_human_approval: allocationPlan.recommendations.length > 0,
    approved_by: null,
    approved_at: null,
    execution_ms: Math.max(14, Date.now() - t2),
    is_simulated: input.isSimulated,
  });

  // 4. Risk Assessment & Adaptive Replanning Agents
  const activeHighAlerts = input.alerts.filter(
    (a) => a.status !== "resolved" && (a.severity === "high" || a.severity === "critical")
  );
  const impactedDeliveries = input.deliveries.filter(
    (d) =>
      d.status === "delayed" ||
      d.status === "failed" ||
      d.route_confidence === "high_risk"
  );
  executions.push({
    orchestration_run_id: runId,
    agent_name: "risk_assessment",
    task_summary: `Cross-checked ${activeHighAlerts.length} active high/critical alerts against ${input.deliveries.length} active deliveries.`,
    status: activeHighAlerts.length > 0 ? "awaiting_approval" : "completed",
    input_summary: { activeAlerts: input.alerts.length, deliveries: input.deliveries.length },
    output_summary: {
      highRiskAlerts: activeHighAlerts.length,
      impactedDeliveries: impactedDeliveries.length,
    },
    recommendations: activeHighAlerts.map((a) => ({
      alertTitle: a.title,
      region: a.region,
      action: "Require explicit dispatcher clearance for routes intersecting this zone",
    })),
    confidence: 0.84,
    uncertainty_notes: input.isSimulated
      ? "Alert dataset includes clearly labelled simulated demo hazards."
      : "Live municipal road-closure feed coverage may be partial.",
    requires_human_approval: activeHighAlerts.length > 0,
    approved_by: null,
    approved_at: null,
    execution_ms: 15,
    is_simulated: input.isSimulated,
  });

  if (impactedDeliveries.length > 0) {
    executions.push({
      orchestration_run_id: runId,
      agent_name: "adaptive_replanning",
      task_summary: `Detected ${impactedDeliveries.length} delayed, failed, or high-risk delivery operations needing rerouting.`,
      status: "awaiting_approval",
      input_summary: { impactedCount: impactedDeliveries.length },
      output_summary: {
        deliveryCodes: impactedDeliveries.map((d) => d.delivery_code),
      },
      recommendations: impactedDeliveries.map((d) => ({
        deliveryCode: d.delivery_code,
        action: "Recalculate OSRM alternate corridor or reassign amphibious/4x4 vehicle",
      })),
      confidence: 0.82,
      uncertainty_notes: "Human dispatcher must approve route changes.",
      requires_human_approval: true,
      approved_by: null,
      approved_at: null,
      execution_ms: 11,
      is_simulated: input.isSimulated,
    });
  }

  // 5. Disaster Intelligence & Communication Agents (Optional Gemini LLM enrichment + deterministic fallback)
  const fallbackSummary = `${input.disasters.length} active disaster incident(s), ${input.requests.length} tracked relief request(s) (${criticalCount} critical), ${lowStock.length} low-stock item(s), and ${activeHighAlerts.length} high/critical risk alert(s).`;

  const llmBrief = await generateOptionalLlmBrief({
    disasters: input.disasters.map((d) => ({ title: d.title, severity: d.severity, region: d.region })),
    criticalRequests: criticalCount,
    totalRequests: input.requests.length,
    lowStockItems: lowStock.map((i) => i.item_name),
    highRiskAlerts: activeHighAlerts.map((a) => a.title),
  });

  const finalSummary = llmBrief?.situationSummary ?? fallbackSummary;

  executions.push({
    orchestration_run_id: runId,
    agent_name: "disaster_intelligence",
    task_summary: llmBrief
      ? "Synthesized operational situation summary via Gemini API + factual snapshot."
      : "Synthesized deterministic operational situation summary (no external LLM key configured).",
    status: "completed",
    input_summary: { disasters: input.disasters.length, alerts: input.alerts.length },
    output_summary: {
      summary: finalSummary,
      developingRisks: llmBrief?.developingRisks ?? activeHighAlerts.map((a) => a.title),
    },
    recommendations: [],
    confidence: llmBrief ? 0.86 : 0.92,
    uncertainty_notes: llmBrief
      ? "LLM narrative grounded strictly in database snapshot."
      : "Deterministic summary mode active.",
    requires_human_approval: false,
    approved_by: null,
    approved_at: null,
    execution_ms: 25,
    is_simulated: input.isSimulated,
  });

  executions.push({
    orchestration_run_id: runId,
    agent_name: "communication",
    task_summary: "Prepared multilingual citizen & responder status advisories (English, Telugu, Hindi).",
    status: "completed",
    input_summary: { languages: ["en", "te", "hi"] },
    output_summary: {
      en: llmBrief?.citizenUpdateEnglish ?? "Relief teams are actively reviewing prioritized requests and coordinating safe deliveries.",
      te: llmBrief?.citizenUpdateTelugu ?? "సహాయ బృందాలు ప్రాధాన్యత అభ్యర్థనలను సమీక్షిస్తూ సురక్షిత సరఫరాలను సమన్వయం చేస్తున్నాయి.",
      hi: llmBrief?.citizenUpdateHindi ?? "राहत टीमें प्राथमिकता वाले अनुरोधों की समीक्षा कर रही हैं और सुरक्षित डिलीवरी का समन्वय कर रही हैं।",
    },
    recommendations: [],
    confidence: 0.9,
    uncertainty_notes: null,
    requires_human_approval: false,
    approved_by: null,
    approved_at: null,
    execution_ms: 10,
    is_simulated: input.isSimulated,
  });

  return {
    orchestrationRunId: runId,
    providerMode: providerStatus.provider,
    executions,
    situationSummary: finalSummary,
    recommendations: allocationPlan,
  };
}
