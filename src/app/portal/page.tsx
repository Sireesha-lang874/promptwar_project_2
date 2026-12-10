import Link from "next/link";
import { Suspense } from "react";
import {
  Activity,
  Bot,
  Boxes,
  Building2,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function PortalContent() {
  const session = await getAuthSession();

  if (!session.supabaseConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Supabase Connection Pending</CardTitle>
          <CardDescription>
            Connect your Supabase project URL and publishable key to enable user
            sessions, role dashboards, and citizen request history.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild>
            <Link href="/setup">Open Setup Guide</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/request">Public Request Form</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!session.authenticated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sign In to Access Your Role Portal</CardTitle>
          <CardDescription>
            Citizens can also submit emergency help requests or track an ID
            without signing in.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/auth/login">Sign In</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/request">Request Emergency Help</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const role = session.profile?.role ?? "citizen";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-2xl">
                Welcome, {session.profile?.full_name || session.email}
              </CardTitle>
              <CardDescription>{session.email}</CardDescription>
            </div>
            <Badge variant="default" className="text-sm px-4 py-1.5">
              <ShieldCheck className="h-4 w-4 mr-1" />
              Role: {role.replaceAll("_", " ").toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Button asChild variant="secondary" className="justify-start">
            <Link href="/request">Submit Emergency Request</Link>
          </Button>
          <Button asChild variant="secondary" className="justify-start">
            <Link href="/track">Track Request by ID</Link>
          </Button>
          <Button asChild variant="secondary" className="justify-start">
            <Link href="/volunteers">
              <Users className="h-4 w-4" /> Volunteer Portal
            </Link>
          </Button>

          {(role === "centre_manager" || role === "dispatcher" || role === "admin") && (
            <>
              <Button asChild className="justify-start">
                <Link href="/dashboard">
                  <Activity className="h-4 w-4" /> Command Dashboard
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/inventory">
                  <Boxes className="h-4 w-4" /> Inventory & Allocations
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/centres">
                  <Building2 className="h-4 w-4" /> Relief Centres
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/fleet">
                  <Truck className="h-4 w-4" /> Fleet Tracking
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/ai-control">
                  <Bot className="h-4 w-4" /> AI Swarm Control
                </Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PortalPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="p-8 text-sm text-[#665B72]">Loading portal...</div>}>
        <PortalContent />
      </Suspense>
    </div>
  );
}
