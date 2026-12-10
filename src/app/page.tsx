"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  Boxes,
  Compass,
  Globe,
  HeartHandshake,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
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

const AGENTS = [
  {
    name: "Disaster Intelligence Agent",
    desc: "Synthesizes active incident feeds, regional impact zones, and emerging risk trends.",
  },
  {
    name: "Emergency Prioritization Agent",
    desc: "Scores requests using transparent vulnerability, severity, and proximity rules + duplicate checks.",
  },
  {
    name: "Inventory Agent",
    desc: "Audits relief centre stock, detects shortages, monitors cold-chain expiry, and suggests transfers.",
  },
  {
    name: "Supply-Demand Matching Agent",
    desc: "Pairs prioritized requests with compatible inventory while enforcing fairness across regions.",
  },
  {
    name: "Logistics Agent",
    desc: "Selects healthy vehicles matching load capacity and coordinates multi-stop relief dispatches.",
  },
  {
    name: "Risk Assessment Agent",
    desc: "Cross-checks route corridors against flood, weather, and road-closure alerts before dispatch.",
  },
  {
    name: "Adaptive Replanning Agent",
    desc: "Detects delayed or failed deliveries and recommends reroutes or vehicle reassignment.",
  },
  {
    name: "Communication Agent",
    desc: "Delivers clear, calm status updates in English, Telugu (తెలుగు), and Hindi (हिन्दी).",
  },
];

export default function LandingPage() {
  const { t } = useAppPreferences();

  return (
    <div className="flex flex-col">
      {/* Official Emergency Notice */}
      <div className="border-b border-[#F8D7E9] bg-[#FFF8FC] px-4 py-2.5 text-center text-xs sm:text-sm text-[#452568]">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
          <span>{t.officialServicesNotice}</span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="bg-resq-hero border-b border-[#EADCF5] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DCC8FA] bg-white/80 px-4 py-1.5 text-xs font-semibold text-[#452568] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#6F45A8]" aria-hidden="true" />
                {t.tagline}
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-[#292235] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                {t.heroTitle}
              </h1>

              <p className="max-w-2xl text-lg text-[#665B72] leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Button asChild size="lg" variant="default">
                  <Link href="/request">
                    <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    {t.ctaEmergencyHelp}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="secondary">
                  <Link href="/dashboard">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                    {t.ctaExplorePlatform}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/auth/login">
                    {t.ctaSignIn}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs sm:text-sm text-[#665B72]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#146C43]" />
                  No login required to request help
                </span>
                <span className="flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-[#6F45A8]" />
                  English · తెలుగు · हिन्दी
                </span>
                <span className="flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-[#6F45A8]" />
                  Human-in-the-loop safety checks
                </span>
              </div>
            </div>

            {/* Calm operational preview card */}
            <div className="lg:col-span-5">
              <Card className="bg-white/95 p-2 shadow-xl border-[#DCC8FA]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="default">Live Swarm Architecture</Badge>
                    <Badge variant="blush">WCAG AA Accessible</Badge>
                  </div>
                  <CardTitle className="pt-2 text-xl">
                    End-to-End Humanitarian Coordination
                  </CardTitle>
                  <CardDescription>
                    Every step from citizen distress intake to confirmed relief
                    delivery is auditable, fair, and risk-checked.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      icon: MapPin,
                      title: "1. Citizen Request & Pinpoint Location",
                      sub: "GPS, interactive map pin, duplicate check, unique tracking ID",
                    },
                    {
                      icon: Bot,
                      title: "2. Deterministic + AI Swarm Triage",
                      sub: "Transparent urgency rules + multi-agent resource matching",
                    },
                    {
                      icon: Boxes,
                      title: "3. Transactional Stock Reservation",
                      sub: "Row-locked reservations prevent double allocation or negative stock",
                    },
                    {
                      icon: Compass,
                      title: "4. Hazard-Aware Routing & Dispatch",
                      sub: "OSRM routing cross-checked against flood & road-closure alerts",
                    },
                  ].map((step) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.title}
                        className="flex items-start gap-3 rounded-xl border border-[#EADCF5] bg-[#FFF8FC] p-3.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDE1FF] text-[#6F45A8]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#292235]">
                            {step.title}
                          </p>
                          <p className="text-xs text-[#665B72]">{step.sub}</p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <Badge variant="blush">Complete Operational Stack</Badge>
          <h2 className="text-3xl font-bold text-[#292235]">
            Built for Affected Citizens and Authorized Responders
          </h2>
          <p className="text-[#665B72]">
            Strict role-based access keeps citizen data protected while giving
            dispatchers, centre managers, and volunteers real-time tools.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: HeartHandshake,
              title: "Citizen Emergency Portal",
              desc: "Calm, guided intake with GPS/map pin selection, vulnerability flags, photo attachments, and live status timeline.",
              href: "/request",
              cta: "Open Request Form",
            },
            {
              icon: Activity,
              title: "Emergency Command Dashboard",
              desc: "Real-time situational overview with geographic heatmaps, supply-demand analytics, and priority filters.",
              href: "/dashboard",
              cta: "View Dashboard",
            },
            {
              icon: Truck,
              title: "Fleet & Vehicle Tracking",
              desc: "Monitor ambulances, 4x4s, relief trucks, and boats with clear distinction between live GPS and demo simulation.",
              href: "/fleet",
              cta: "Inspect Fleet",
            },
            {
              icon: Compass,
              title: "Intelligent Route Planning",
              desc: "OSRM-powered multi-stop routing with hazard intersection checks, confidence badges, and dispatcher sign-off.",
              href: "/routing",
              cta: "Plan Route",
            },
            {
              icon: Boxes,
              title: "Supply & Inventory Control",
              desc: "Track food, water, cold-chain medicines, expiry dates, transfers, and transactional reservations.",
              href: "/inventory",
              cta: "Manage Inventory",
            },
            {
              icon: Users,
              title: "Volunteers & Relief Centres",
              desc: "Coordinate certified volunteer tasks, safety check-ins, shelter capacity, and inter-centre transfers.",
              href: "/volunteers",
              cta: "Open Volunteer Hub",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} className="flex flex-col justify-between bg-resq-card-soft">
                <CardHeader>
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDE1FF] text-[#6F45A8]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle>{feat.title}</CardTitle>
                  <CardDescription>{feat.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href={feat.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6F45A8] hover:text-[#452568]"
                  >
                    {feat.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* AI Multi-Agent Overview */}
      <section className="border-y border-[#EADCF5] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-2">
              <Badge variant="default">AI Swarm Orchestration</Badge>
              <h2 className="text-3xl font-bold text-[#292235]">
                Eight Cooperating Agents Under Human Governance
              </h2>
              <p className="text-[#665B72]">
                Safety-critical prioritization and route risk decisions rely on
                transparent deterministic rules; high-impact actions always
                require human dispatcher authorization.
              </p>
            </div>
            <Button asChild variant="secondary">
              <Link href="/ai-control">Open AI Control Centre</Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AGENTS.map((agent) => (
              <Card key={agent.name} className="bg-[#FFF8FC]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-[#452568]">
                    {agent.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[#665B72] leading-relaxed">
                    {agent.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Accessibility & Trust */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <Card className="bg-gradient-to-r from-[#EDE1FF]/70 via-[#FFF8FC] to-[#FCEAF3]/80 border-[#DCC8FA]">
          <CardContent className="p-8 grid gap-6 md:grid-cols-3 items-center">
            <div className="md:col-span-2 space-y-2">
              <h2 className="text-2xl font-bold text-[#292235]">
                Designed for Stress-Free Accessibility & Honest Transparency
              </h2>
              <p className="text-sm text-[#665B72] leading-relaxed">
                Adjust text scale (100%–125%), toggle High-Contrast Mode or
                Reduced Motion, and switch seamlessly between English, Telugu,
                and Hindi from the header toolbar. Simulated demo scenarios are
                always explicitly labelled and never mixed with live operational
                records.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Button asChild>
                <Link href="/request">Submit Help Request</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/track">Track Existing ID</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
