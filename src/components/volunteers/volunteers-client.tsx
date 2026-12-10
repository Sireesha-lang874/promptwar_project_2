"use client";

import React, { useState } from "react";
import { CheckCircle2, HeartPulse, ShieldAlert, UserCheck, Users } from "lucide-react";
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
import { DEMO_VOLUNTEERS, DEMO_VOLUNTEER_TASKS } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { Volunteer, VolunteerTask } from "@/types/database";

export function VolunteersClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="Volunteer Coordination & Safety Portal"
    >
      {({ isDemoMode }) => <VolunteersInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function VolunteersInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>(
    isDemoMode ? DEMO_VOLUNTEERS : snapshot.volunteers
  );
  const [tasks, setTasks] = useState<VolunteerTask[]>(
    isDemoMode ? DEMO_VOLUNTEER_TASKS : snapshot.volunteerTasks
  );
  const [serviceArea, setServiceArea] = useState("");
  const [skillsText, setSkillsText] = useState("First Aid, Distribution");
  const [trainingStatus, setTrainingStatus] =
    useState<Volunteer["training_status"]>("basic_certified");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleRegisterVolunteer(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setStatusMsg("Simulated Demo Mode: Connect Supabase to register volunteer records.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data, error } = await supabase
      .from("volunteers")
      .upsert({
        profile_id: userData.user.id,
        service_area: serviceArea.trim(),
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        training_status: trainingStatus,
        last_safety_checkin_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) {
      setStatusMsg(`Error: ${error.message}`);
      return;
    }
    if (data) {
      setVolunteers((prev) => [data as Volunteer, ...prev.filter((v) => v.id !== data.id)]);
      setStatusMsg("Volunteer profile saved.");
    }
  }

  async function handleTaskUpdate(
    task: VolunteerTask,
    nextStatus: VolunteerTask["status"]
  ) {
    if (nextStatus === "accepted" && task.category === "transport" && !task.route_verified) {
      setStatusMsg(
        "Safety Block: Volunteers cannot be assigned to transport tasks on unverified routes."
      );
      return;
    }
    if (isDemoMode) {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("volunteer_tasks")
      .update({ status: nextStatus })
      .eq("id", task.id)
      .select("*")
      .single();
    if (data) {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? (data as VolunteerTask) : t))
      );
    }
  }

  async function handleSafetyCheckIn(volId: string, safetyStatus: Volunteer["safety_status"]) {
    if (isDemoMode) {
      setVolunteers((prev) =>
        prev.map((v) =>
          v.id === volId
            ? { ...v, safety_status: safetyStatus, last_safety_checkin_at: new Date().toISOString() }
            : v
        )
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("volunteers")
      .update({
        safety_status: safetyStatus,
        last_safety_checkin_at: new Date().toISOString(),
      })
      .eq("id", volId)
      .select("*")
      .single();
    if (data) {
      setVolunteers((prev) =>
        prev.map((v) => (v.id === volId ? (data as Volunteer) : v))
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#292235]">
          Volunteer Management & Safety Portal
        </h1>
        <p className="text-sm text-[#665B72]">
          Personal volunteer details are protected by Row Level Security. Transport tasks require verified safe routes before assignment.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-[#DCC8FA] bg-[#EDE1FF]/60 p-3 text-xs font-semibold text-[#452568]"
        >
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Volunteer Directory & Safety Check-ins */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#6F45A8]" />
              Registered Volunteers & Safety Check-Ins
            </CardTitle>
            <CardDescription>
              Track availability, certifications, and field safety check-in timestamps
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {volunteers.map((v) => (
              <div
                key={v.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#EADCF5] bg-[#FFF8FC] p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#292235]">
                      Area: {v.service_area}
                    </span>
                    <Badge variant={v.safety_status === "safe" ? "success" : "critical"}>
                      {v.safety_status.replaceAll("_", " ")}
                    </Badge>
                    <Badge variant="default">{v.training_status.replaceAll("_", " ")}</Badge>
                    {v.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
                  </div>
                  <p className="text-xs text-[#665B72]">
                    Skills: {v.skills.join(", ") || "General Relief"} · Last check-in:{" "}
                    {formatRelativeTime(v.last_safety_checkin_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleSafetyCheckIn(v.id, "safe")}
                  >
                    <HeartPulse className="h-3.5 w-3.5" />
                    Check-In Safe
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => handleSafetyCheckIn(v.id, "emergency")}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Escalate
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Registration Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCheck className="h-4 w-4 text-[#6F45A8]" />
              Volunteer Profile & Availability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterVolunteer} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Service Area / Mandal</label>
                <Input
                  required
                  value={serviceArea}
                  onChange={(e) => setServiceArea(e.target.value)}
                  placeholder="Kakinada / Amalapuram"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Skills (comma-separated)</label>
                <Input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Training Certification</label>
                <NativeSelect
                  value={trainingStatus}
                  onChange={(e) =>
                    setTrainingStatus(e.target.value as Volunteer["training_status"])
                  }
                >
                  <option value="pending">Pending Orientation</option>
                  <option value="basic_certified">Basic Relief Certified</option>
                  <option value="medical_certified">Medical First-Aid Certified</option>
                  <option value="logistics_certified">Logistics & Fleet Certified</option>
                </NativeSelect>
              </div>
              <Button type="submit" className="w-full">
                Save Volunteer Profile
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>Volunteer Task Assignments</CardTitle>
          <CardDescription>
            Supports Supply Packing, Distribution, Transport, Communication, Centre Management, and Community Support
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#EADCF5] bg-white p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#292235]">{task.title}</span>
                  <Badge variant="blush">{task.category.replaceAll("_", " ")}</Badge>
                  <Badge variant={task.status === "completed" ? "success" : "default"}>
                    {task.status}
                  </Badge>
                  <Badge variant={task.route_verified ? "success" : "warning"}>
                    {task.route_verified ? "Route Verified" : "Route Unverified"}
                  </Badge>
                </div>
                {task.description && (
                  <p className="text-xs text-[#665B72] mt-1">{task.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => handleTaskUpdate(task, "accepted")}
                >
                  Accept
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="success"
                  onClick={() => handleTaskUpdate(task, "completed")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Complete
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
