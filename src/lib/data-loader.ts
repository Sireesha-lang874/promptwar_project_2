import { getAuthSession, hasRole, RESPONDER_ROLES } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  AgentExecution,
  Allocation,
  Delivery,
  Disaster,
  EmergencyRequest,
  InventoryItem,
  ReliefCentre,
  RiskAlert,
  Vehicle,
  Volunteer,
  VolunteerTask,
} from "@/types/database";

export interface OperationalSnapshot {
  supabaseConfigured: boolean;
  authenticated: boolean;
  isAuthorizedResponder: boolean;
  userRole: string | null;
  disasters: Disaster[];
  requests: EmergencyRequest[];
  centres: ReliefCentre[];
  inventory: InventoryItem[];
  vehicles: Vehicle[];
  deliveries: Delivery[];
  allocations: Allocation[];
  alerts: RiskAlert[];
  volunteers: Volunteer[];
  volunteerTasks: VolunteerTask[];
  agentExecutions: AgentExecution[];
}

export async function loadOperationalSnapshot(): Promise<OperationalSnapshot> {
  const session = await getAuthSession();

  if (!session.supabaseConfigured) {
    return {
      supabaseConfigured: false,
      authenticated: false,
      isAuthorizedResponder: false,
      userRole: null,
      disasters: [],
      requests: [],
      centres: [],
      inventory: [],
      vehicles: [],
      deliveries: [],
      allocations: [],
      alerts: [],
      volunteers: [],
      volunteerTasks: [],
      agentExecutions: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseConfigured: false,
      authenticated: false,
      isAuthorizedResponder: false,
      userRole: null,
      disasters: [],
      requests: [],
      centres: [],
      inventory: [],
      vehicles: [],
      deliveries: [],
      allocations: [],
      alerts: [],
      volunteers: [],
      volunteerTasks: [],
      agentExecutions: [],
    };
  }

  const isResponder = hasRole(session.profile?.role, RESPONDER_ROLES);

  const [disastersRes, centresRes, alertsRes] = await Promise.all([
    supabase.from("disasters").select("*").order("started_at", { ascending: false }),
    supabase.from("relief_centres").select("*").order("name", { ascending: true }),
    supabase.from("risk_alerts").select("*").order("issued_at", { ascending: false }),
  ]);

  if (!session.authenticated || !isResponder) {
    return {
      supabaseConfigured: true,
      authenticated: session.authenticated,
      isAuthorizedResponder: false,
      userRole: session.profile?.role ?? null,
      disasters: (disastersRes.data as Disaster[] | null) ?? [],
      requests: [],
      centres: (centresRes.data as ReliefCentre[] | null) ?? [],
      inventory: [],
      vehicles: [],
      deliveries: [],
      allocations: [],
      alerts: (alertsRes.data as RiskAlert[] | null) ?? [],
      volunteers: [],
      volunteerTasks: [],
      agentExecutions: [],
    };
  }

  const [reqRes, invRes, vehRes, delRes, allocRes, volRes, taskRes, execRes] =
    await Promise.all([
      supabase
        .from("emergency_requests")
        .select("*")
        .order("urgency_score", { ascending: false }),
      supabase.from("inventory_items").select("*").order("item_name", { ascending: true }),
      supabase.from("vehicles").select("*").order("registration_number", { ascending: true }),
      supabase.from("deliveries").select("*").order("created_at", { ascending: false }),
      supabase.from("allocations").select("*").order("created_at", { ascending: false }),
      supabase.from("volunteers").select("*").order("created_at", { ascending: false }),
      supabase.from("volunteer_tasks").select("*").order("created_at", { ascending: false }),
      supabase
        .from("agent_executions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

  return {
    supabaseConfigured: true,
    authenticated: true,
    isAuthorizedResponder: true,
    userRole: session.profile?.role ?? null,
    disasters: (disastersRes.data as Disaster[] | null) ?? [],
    requests: (reqRes.data as EmergencyRequest[] | null) ?? [],
    centres: (centresRes.data as ReliefCentre[] | null) ?? [],
    inventory: (invRes.data as InventoryItem[] | null) ?? [],
    vehicles: (vehRes.data as Vehicle[] | null) ?? [],
    deliveries: (delRes.data as Delivery[] | null) ?? [],
    allocations: (allocRes.data as Allocation[] | null) ?? [],
    alerts: (alertsRes.data as RiskAlert[] | null) ?? [],
    volunteers: (volRes.data as Volunteer[] | null) ?? [],
    volunteerTasks: (taskRes.data as VolunteerTask[] | null) ?? [],
    agentExecutions: (execRes.data as AgentExecution[] | null) ?? [],
  };
}
