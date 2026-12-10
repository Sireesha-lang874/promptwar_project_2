import Link from "next/link";
import { CheckCircle2, Database, Key, ShieldAlert, Terminal } from "lucide-react";
import { getAiProviderStatus, getOsrmBaseUrl, isSupabaseConfigured } from "@/lib/env";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function SetupPage() {
  const supabaseReady = isSupabaseConfigured();
  const aiStatus = getAiProviderStatus();
  const osrmUrl = getOsrmBaseUrl();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="space-y-2">
        <Badge variant={supabaseReady ? "success" : "warning"}>
          {supabaseReady ? "Supabase Connected" : "Supabase Configuration Required"}
        </Badge>
        <h1 className="text-3xl font-bold text-[#292235]">
          ResQFlow AI Environment & Supabase Setup
        </h1>
        <p className="text-[#665B72]">
          Configure your live Supabase PostgreSQL, Auth, Realtime, and optional
          AI / email keys. No fake credentials are stored in this repository.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-[#6F45A8]" />
              Supabase Backend
            </CardTitle>
            <CardDescription>Auth, PostgreSQL, RLS & Realtime</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={supabaseReady ? "success" : "critical"}>
              {supabaseReady ? "Configured" : "Not Connected"}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Key className="h-4 w-4 text-[#6F45A8]" />
              AI Orchestration
            </CardTitle>
            <CardDescription>Server-side Gemini / OpenAI</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={aiStatus.configured ? "success" : "default"}>
              {aiStatus.configured
                ? `Active: ${aiStatus.provider}`
                : "Deterministic Rules Fallback"}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="h-4 w-4 text-[#6F45A8]" />
              Routing Engine
            </CardTitle>
            <CardDescription>OSRM geospatial adapter</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs font-mono text-[#665B72] break-all">{osrmUrl}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>1. Add Environment Variables</CardTitle>
          <CardDescription>
            Create <code className="font-mono">.env.local</code> in the project root
            (or configure in Vercel Project Settings):
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-xl bg-[#292235] p-4 text-xs text-[#FFF8FC] font-mono leading-relaxed">
{`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# Optional server-only keys:
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
RESEND_API_KEY=`}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Apply Database Migrations & RLS Policies</CardTitle>
          <CardDescription>
            Run the three SQL migration files in your Supabase SQL Editor in order:
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="space-y-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#6F45A8]" />
              <code className="rounded bg-[#EDE1FF] px-2 py-0.5 font-mono text-xs">
                supabase/migrations/0001_initial_schema.sql
              </code>
              <span className="text-[#665B72]">— Core tables, enums, transactional RPCs</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#6F45A8]" />
              <code className="rounded bg-[#EDE1FF] px-2 py-0.5 font-mono text-xs">
                supabase/migrations/0002_rls_policies.sql
              </code>
              <span className="text-[#665B72]">— Row Level Security & Storage bucket policies</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#6F45A8]" />
              <code className="rounded bg-[#EDE1FF] px-2 py-0.5 font-mono text-xs">
                supabase/migrations/0003_realtime_and_tracking.sql
              </code>
              <span className="text-[#665B72]">— Realtime publication & safe public tracking lookup</span>
            </li>
          </ul>
          <div className="rounded-xl border border-[#F8D7E9] bg-[#FCEAF3] p-4 text-xs text-[#292235] flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#6F45A8] mt-0.5" />
            <span>
              To promote an administrator or dispatcher account after signing up, run{" "}
              <code className="font-mono">
                update public.profiles set role = &apos;admin&apos; where email = &apos;you@example.com&apos;;
              </code>{" "}
              directly in the Supabase SQL Editor. Users cannot elevate their own roles from the UI.
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/dashboard">Open Command Dashboard</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/request">Open Citizen Emergency Form</Link>
        </Button>
      </div>
    </div>
  );
}
