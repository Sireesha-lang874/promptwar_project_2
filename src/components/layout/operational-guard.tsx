"use client";

import React from "react";
import Link from "next/link";
import { FlaskConical, Lock, Settings } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface OperationalGuardProps {
  supabaseConfigured: boolean;
  authenticated: boolean;
  isAuthorizedResponder: boolean;
  userRole: string | null;
  moduleTitle: string;
  children: (mode: { isDemoMode: boolean }) => React.ReactNode;
}

export function OperationalGuard({
  supabaseConfigured,
  authenticated,
  isAuthorizedResponder,
  userRole,
  moduleTitle,
  children,
}: OperationalGuardProps) {
  const { demoSimulationEnabled, setDemoSimulationEnabled } =
    useAppPreferences();

  if (supabaseConfigured && authenticated && isAuthorizedResponder) {
    return <>{children({ isDemoMode: false })}</>;
  }

  if (demoSimulationEnabled) {
    return (
      <div className="space-y-4">
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#6F45A8] bg-[#FCEAF3]/70 px-4 py-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#452568]">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>
                <strong>SIMULATED DEMO VIEW ({moduleTitle}):</strong> Displaying
                simulated scenario data for inspection. Live database mutations are
                disabled until Supabase is connected with responder credentials.
              </span>
            </div>
            <Badge variant="simulated">SIMULATED DATA</Badge>
          </div>
        </div>
        {children({ isDemoMode: true })}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDE1FF] text-[#6F45A8]">
            <Lock className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">{moduleTitle}</CardTitle>
          <CardDescription>
            {!supabaseConfigured
              ? "Supabase is not connected yet. Connect your project or enable Demo Simulation Preview to explore this module."
              : !authenticated
                ? "Please sign in with an authorized responder account (Centre Manager, Dispatcher, or Administrator)."
                : `Your current role (${userRole ?? "citizen"}) does not have access to operational command tools.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {!supabaseConfigured ? (
            <Button asChild>
              <Link href="/setup">
                <Settings className="h-4 w-4" />
                Connect Supabase
              </Link>
            </Button>
          ) : !authenticated ? (
            <Button asChild>
              <Link href="/auth/login">Sign In as Responder</Link>
            </Button>
          ) : (
            <Button asChild variant="secondary">
              <Link href="/portal">Return to Citizen Portal</Link>
            </Button>
          )}
          <Button
            type="button"
            variant="blush"
            onClick={() => setDemoSimulationEnabled(true)}
          >
            <FlaskConical className="h-4 w-4" />
            Preview with Demo Simulation
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
