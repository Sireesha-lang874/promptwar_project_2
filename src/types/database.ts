export type UserRole =
  | "citizen"
  | "volunteer"
  | "centre_manager"
  | "dispatcher"
  | "admin";

export type SupportedLocale = "en" | "te" | "hi";

export type DisasterType =
  | "flood"
  | "cyclone"
  | "earthquake"
  | "landslide"
  | "heatwave"
  | "fire"
  | "other";

export type SeverityLevel = "low" | "moderate" | "high" | "critical";

export type RequestCategory =
  | "food"
  | "drinking_water"
  | "medical_assistance"
  | "medicines"
  | "shelter"
  | "hygiene_supplies"
  | "childcare_essentials"
  | "elderly_assistance"
  | "other";

export type DeliveryLifecycleStatus =
  | "submitted"
  | "verified"
  | "prioritized"
  | "supplies_reserved"
  | "dispatch_approved"
  | "vehicle_assigned"
  | "dispatched"
  | "in_transit"
  | "delivered"
  | "delivery_confirmed"
  | "delayed"
  | "cancelled"
  | "failed"
  | "replanning"
  | "awaiting_verification";

export type PriorityLevel = "low" | "medium" | "high" | "critical";

export type CentreType =
  | "warehouse"
  | "distribution_centre"
  | "shelter"
  | "medical_centre"
  | "community_relief_point";

export type InventoryCategory =
  | "food"
  | "water"
  | "medicines"
  | "hygiene_kits"
  | "blankets"
  | "shelter_materials"
  | "other";

export type VehicleType =
  | "ambulance"
  | "relief_truck"
  | "van"
  | "boat"
  | "drone"
  | "motorcycle"
  | "utility_4x4";

export type AgentName =
  | "disaster_intelligence"
  | "emergency_prioritization"
  | "inventory"
  | "supply_demand_matching"
  | "logistics"
  | "risk_assessment"
  | "adaptive_replanning"
  | "communication"
  | "orchestrator";

export interface AccessibilityPreferences {
  highContrast: boolean;
  textScale: 1 | 1.125 | 1.25;
  reducedMotion: boolean;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  preferred_language: SupportedLocale;
  accessibility_preferences: AccessibilityPreferences;
  created_at: string;
  updated_at: string;
}

export interface Disaster {
  id: string;
  title: string;
  disaster_type: DisasterType;
  severity: SeverityLevel;
  status: "monitoring" | "active" | "contained" | "resolved";
  region: string;
  latitude: number;
  longitude: number;
  radius_km: number;
  description: string | null;
  source_attribution: string;
  is_simulated: boolean;
  started_at: string;
  updated_at: string;
}

export interface ReliefCentre {
  id: string;
  name: string;
  centre_type: CentreType;
  operational_status: "operational" | "limited" | "overloaded" | "offline";
  address: string;
  region: string;
  latitude: number;
  longitude: number;
  supply_capacity: number;
  shelter_capacity: number;
  current_occupancy: number;
  manager_id: string | null;
  contact_phone: string | null;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface PriorityExplanation {
  rule_score: number;
  factors: Array<{ label: string; points: number; reason: string }>;
  duplicate_warning?: string | null;
  ai_summary?: string | null;
}

export interface EmergencyRequest {
  id: string;
  tracking_code: string;
  disaster_id: string | null;
  citizen_id: string | null;
  category: RequestCategory;
  status: DeliveryLifecycleStatus;
  urgency_score: number;
  priority_level: PriorityLevel;
  priority_explanation: PriorityExplanation;
  affected_people: number;
  vulnerability_flags: string[];
  assistance_details: string;
  quantity_requested: number;
  unit: string;
  latitude: number | null;
  longitude: number | null;
  address_or_landmark: string;
  location_source: "gps" | "map_pin" | "manual";
  contact_method: string;
  contact_value: string;
  safe_contact_instructions: string | null;
  accessibility_needs: string | null;
  supporting_image_url: string | null;
  duplicate_of_id: string | null;
  no_longer_needed: boolean;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface RequestTimelineEvent {
  id: string;
  request_id: string;
  status: DeliveryLifecycleStatus;
  note: string | null;
  actor_id: string | null;
  actor_role: string | null;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  centre_id: string;
  item_name: string;
  category: InventoryCategory;
  quantity: number;
  reserved_quantity: number;
  unit: string;
  reorder_threshold: number;
  storage_conditions: string | null;
  expiry_date: string | null;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  registration_number: string;
  vehicle_type: VehicleType;
  capacity_kg: number;
  capacity_units: number;
  availability: "available" | "assigned" | "in_transit" | "maintenance" | "offline";
  maintenance_status: "healthy" | "service_due" | "in_maintenance" | "out_of_service";
  assigned_driver_id: string | null;
  home_centre_id: string | null;
  current_lat: number | null;
  current_lng: number | null;
  destination_lat: number | null;
  destination_lng: number | null;
  tracking_mode: "live_gps" | "manual_checkin" | "simulated_demo" | "untracked";
  last_location_at: string | null;
  availability_schedule: Array<{ day: string; shift: string; available: boolean }>;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface RiskAlert {
  id: string;
  disaster_id: string | null;
  alert_type: "weather" | "flood" | "road_closure" | "delivery_risk" | "centre_disruption" | "official_advisory";
  severity: SeverityLevel;
  title: string;
  description: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
  radius_km: number | null;
  source_attribution: string;
  status: "active" | "acknowledged" | "escalated" | "resolved";
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  is_simulated: boolean;
  issued_at: string;
}

export interface Delivery {
  id: string;
  delivery_code: string;
  request_id: string | null;
  allocation_id: string | null;
  origin_centre_id: string | null;
  vehicle_id: string | null;
  driver_id: string | null;
  status: DeliveryLifecycleStatus;
  stops: Array<{ label: string; lat: number; lng: number; eta?: string }>;
  route_geometry: Array<[number, number]> | null;
  distance_km: number | null;
  eta_minutes: number | null;
  estimated_arrival_at: string | null;
  route_confidence: "verified" | "caution" | "unverified" | "high_risk";
  route_source: string;
  known_hazards: Array<{ title: string; severity: SeverityLevel; source: string }>;
  high_risk_approved_by: string | null;
  dispatched_at: string | null;
  delivered_at: string | null;
  confirmed_at: string | null;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Allocation {
  id: string;
  request_id: string;
  centre_id: string;
  inventory_item_id: string;
  quantity_allocated: number;
  fairness_score: number | null;
  priority_score: number | null;
  rationale: string;
  status: "recommended" | "approved" | "rejected" | "dispatched" | "completed" | "reallocated";
  approved_by: string | null;
  approved_at: string | null;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Volunteer {
  id: string;
  profile_id: string;
  skills: string[];
  availability_status: "available" | "on_task" | "resting" | "unavailable";
  service_area: string;
  latitude: number | null;
  longitude: number | null;
  contact_preference: string;
  training_status: "pending" | "basic_certified" | "medical_certified" | "logistics_certified";
  last_safety_checkin_at: string | null;
  safety_status: "safe" | "needs_assistance" | "emergency" | "overdue";
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export interface VolunteerTask {
  id: string;
  volunteer_id: string;
  centre_id: string | null;
  delivery_id: string | null;
  category: "supply_packing" | "distribution" | "transport" | "communication" | "centre_management" | "community_support";
  title: string;
  description: string | null;
  status: "assigned" | "accepted" | "in_progress" | "completed" | "declined" | "escalated";
  route_verified: boolean;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentExecution {
  id: string;
  orchestration_run_id: string;
  agent_name: AgentName;
  task_summary: string;
  status: "completed" | "awaiting_approval" | "failed";
  input_summary: Record<string, unknown>;
  output_summary: Record<string, unknown>;
  recommendations: Array<Record<string, unknown>>;
  confidence: number | null;
  uncertainty_notes: string | null;
  requires_human_approval: boolean;
  approved_by: string | null;
  approved_at: string | null;
  execution_ms: number | null;
  is_simulated: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: "request_update" | "dispatch" | "risk_alert" | "inventory" | "volunteer" | "system";
  is_read: boolean;
  related_entity_type: string | null;
  related_entity_id: string | null;
  created_at: string;
}
