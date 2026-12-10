"use client";

import React, { useState } from "react";
import { Bot, CheckCircle2, Play, ShieldAlert } from "lucide-react";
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
import { DEMO_AGENT_EXECUTIONS } from "@/lib/demo-data";
import type { OperationalSnapshot } from "@/lib/data-loader";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { AgentExecution } from "@/types/database";

export function AiControlClient({ snapshot }: { snapshot: OperationalSnapshot }) {
  return (
    <OperationalGuard
      supabaseConfigured={snapshot.supabaseConfigured}
      authenticated={snapshot.authenticated}
      isAuthorizedResponder={snapshot.isAuthorizedResponder}
      userRole={snapshot.userRole}
      moduleTitle="AI Multi-Agent Swarm Control Centre"
    >
      {({ isDemoMode }) => <AiControlInner snapshot={snapshot} isDemoMode={isDemoMode} />}
    </OperationalGuard>
  );
}

function AiControlInner({
  snapshot,
  isDemoMode,
}: {
  snapshot: OperationalSnapshot;
  isDemoMode: boolean;
}) {
  const [executions, setExecutions] = useState<AgentExecution[]>(
    isDemoMode ? DEMO_AGENT_EXECUTIONS : snapshot.agentExecutions
  );
  const [running, setRunning] = useState(false);
  const [providerMode, setProviderMode] = useState<string | null>(null);
  const [situationSummary, setSituationSummary] = useState<string | null>(null);

  async function runOrchestrator() {
    setRunning(true);
    try {
      const res = await fetch("/api/agents/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoMode: isDemoMode }),
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setProviderMode(data.result.providerMode);
        setSituationSummary(data.result.situationSummary);
        const stamped: AgentExecution[] = data.result.executions.map(
          (ex: Omit<AgentExecution, "id" | "created_at">, idx: number) => ({
            ...ex,
            id: `run-${Date.now()}-${idx}`,
            created_at: new Date().toISOString(),
          })
        );
        setExecutions((prev) => [...stamped, ...prev]);
      }
    } finally {
      setRunning(false);
    }
  }

  async function approveExecution(execId: string) {
    if (isDemoMode) {
      setExecutions((prev) =>
        prev.map((e) =>
          e.id === execId
            ? { ...e, status: "completed", approved_at: new Date().toISOString() }
            : e
        )
      );
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    const { data } = await supabase
      .from("agent_executions")
      .update({
        status: "completed",
        approved_by: userData.user?.id ?? null,
        approved_at: new Date().toISOString(),
      })
      .eq("id", execId)
      .select("*")
      .single();

    if (data) {
      setExecutions((prev) =>
        prev.map((e) => (e.id === execId ? (data as AgentExecution) : e))
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#292235]">
            AI Multi-Agent Control Centre
          </h1>
          <p className="text-sm text-[#665B72]">
            Executes coordinated analysis on demand. Agents never falsely appear
            active when idle, and high-impact recommendations require human approval.
          </p>
        </div>
        <Button type="button" onClick={runOrchestrator} disabled={running}>
          <Play className="h-4 w-4" />
          {running ? "Orchestrating Swarm..." : "Run Swarm Orchestration Cycle"}
        </Button>
      </div>

      {situationSummary && (
        <Card className="border-[#DCC8FA] bg-[#EDE1FF]/40">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Latest Orchestrator Brief</CardTitle>
              {providerMode && <Badge variant="default">Mode: {providerMode}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#292235]">{situationSummary}</p>
          </CardContent>
        </Card>
      )}

      {executions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#665B72]">
            No swarm tasks have been executed yet. Click &ldquo;Run Swarm Orchestration
            Cycle&rdquo; to evaluate current requests, inventory, and risk alerts.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {executions.map((exec) => (
            <Card key={exec.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[#6F45A8]" />
                    {exec.agent_name.replaceAll("_", " ").toUpperCase()}
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {exec.is_simulated && <Badge variant="simulated">SIMULATED</Badge>}
                    <Badge
                      variant={
                        exec.status === "completed"
                          ? "success"
                          : exec.status === "awaiting_approval"
                            ? "warning"
                            : "critical"
                      }
                    >
                      {exec.status.replaceAll("_", " ")}
                    </Badge>
                  </div>
                </div>
                <CardDescription>{exec.task_summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FFF8FC] border border-[#EADCF5] p-3">
                  <div>
                    <span className="font-semibold text-[#665B72] block">Confidence</span>
                    <span className="font-bold text-[#292235]">
                      {exec.confidence != null ? `${Math.round(exec.confidence * 100)}%` : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#665B72] block">Executed</span>
                    <span className="font-bold text-[#292235]">
                      {formatRelativeTime(exec.created_at)}
                    </span>
                  </div>
                </div>

                {exec.uncertainty_notes && (
                  <p className="flex items-start gap-1.5 text-[#9A3412] bg-[#FEF3C7] rounded-xl p-2.5">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{exec.uncertainty_notes}</span>
                  </p>
                )}

                {exec.recommendations.length > 0 && (
                  <div className="space-y-1">
                    <span className="font-semibold text-[#292235]">
                      Recommendations ({exec.recommendations.length})
                    </span>
                    <pre className="max-h-32 overflow-auto rounded-xl bg-[#292235] p-2.5 text-[11px] text-[#FFF8FC]">
                      {JSON.stringify(exec.recommendations.slice(0, 3), null, 2)}
                    </pre>
                  </div>
                )}

                {exec.status === "awaiting_approval" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    onClick={() => approveExecution(exec.id)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Authorize Recommendation
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
