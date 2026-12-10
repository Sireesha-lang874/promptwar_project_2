"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  Boxes,
  Building2,
  Compass,
  Contrast,
  Globe,
  HeartHandshake,
  LogIn,
  LogOut,
  Menu,
  Navigation,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences-provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SupportedLocale, UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

interface NavbarProps {
  userEmail: string | null;
  userRole: UserRole | null;
  supabaseConfigured: boolean;
}

export function Navbar({
  userEmail,
  userRole,
  supabaseConfigured,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    locale,
    setLocale,
    t,
    accessibility,
    setHighContrast,
    setTextScale,
    setReducedMotion,
  } = useAppPreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);

  const isResponder =
    userRole === "dispatcher" ||
    userRole === "admin" ||
    userRole === "centre_manager";

  const publicLinks = [
    { href: "/", label: t.nav.home, icon: HeartHandshake },
    { href: "/request", label: t.nav.requestHelp, icon: ShieldAlert },
    { href: "/track", label: t.nav.trackRequest, icon: Navigation },
  ];

  const opsLinks = [
    { href: "/dashboard", label: t.nav.commandCenter, icon: Activity },
    { href: "/ai-control", label: t.nav.aiControl, icon: Bot },
    { href: "/fleet", label: t.nav.fleet, icon: Truck },
    { href: "/routing", label: t.nav.routing, icon: Compass },
    { href: "/inventory", label: t.nav.inventory, icon: Boxes },
    { href: "/centres", label: t.nav.centres, icon: Building2 },
    { href: "/volunteers", label: t.nav.volunteers, icon: Users },
    { href: "/alerts", label: t.nav.alerts, icon: ShieldAlert },
    { href: "/deliveries", label: t.nav.deliveries, icon: Navigation },
  ];

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#EADCF5] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:ring-2 focus-visible:ring-[#6F45A8]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6F45A8] to-[#452568] text-white shadow-sm">
            <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#292235]">
              {t.brand}
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-[#665B72]">
              Humanitarian Swarm Logistics
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {publicLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EDE1FF] text-[#452568]"
                    : "text-[#665B72] hover:bg-[#FFF8FC] hover:text-[#292235]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}

          <div className="mx-1 h-5 w-px bg-[#EADCF5]" aria-hidden="true" />

          {opsLinks.slice(0, isResponder ? opsLinks.length : 4).map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EDE1FF] text-[#452568]"
                    : "text-[#665B72] hover:bg-[#FFF8FC] hover:text-[#292235]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setA11yOpen((prev) => !prev)}
              aria-expanded={a11yOpen}
              aria-label={t.accessibility.title}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{locale.toUpperCase()}</span>
            </Button>

            {a11yOpen && (
              <div
                role="dialog"
                aria-label={t.accessibility.title}
                className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#DCC8FA] bg-white p-4 shadow-xl z-50 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#292235]">
                    {t.accessibility.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setA11yOpen(false)}
                    className="rounded-lg p-1 text-[#665B72] hover:bg-[#EDE1FF]"
                    aria-label="Close accessibility menu"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#665B72]">
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.accessibility.language}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { code: "en", label: "English" },
                        { code: "te", label: "తెలుగు" },
                        { code: "hi", label: "हिन्दी" },
                      ] as Array<{ code: SupportedLocale; label: string }>
                    ).map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setLocale(lang.code)}
                        className={cn(
                          "rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors",
                          locale === lang.code
                            ? "border-[#6F45A8] bg-[#EDE1FF] text-[#452568]"
                            : "border-[#EADCF5] bg-white text-[#292235] hover:bg-[#FFF8FC]"
                        )}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#665B72]">
                    {t.accessibility.textSize}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([1, 1.125, 1.25] as const).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => setTextScale(scale)}
                        className={cn(
                          "rounded-lg border px-2 py-1.5 text-xs font-semibold",
                          accessibility.textScale === scale
                            ? "border-[#6F45A8] bg-[#EDE1FF] text-[#452568]"
                            : "border-[#EADCF5] bg-white text-[#292235]"
                        )}
                      >
                        {Math.round(scale * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-1 border-t border-[#EADCF5]">
                  <label className="flex items-center justify-between text-xs font-medium text-[#292235] cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.accessibility.highContrast}
                    </span>
                    <input
                      type="checkbox"
                      checked={accessibility.highContrast}
                      onChange={(e) => setHighContrast(e.target.checked)}
                      className="h-4 w-4 accent-[#6F45A8]"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs font-medium text-[#292235] cursor-pointer">
                    <span>{t.accessibility.reducedMotion}</span>
                    <input
                      type="checkbox"
                      checked={accessibility.reducedMotion}
                      onChange={(e) => setReducedMotion(e.target.checked)}
                      className="h-4 w-4 accent-[#6F45A8]"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {userEmail ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/portal">
                <Badge variant="default" className="cursor-pointer">
                  {userRole ?? "citizen"}
                </Badge>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t.nav.signOut}
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" variant="default" className="hidden sm:inline-flex">
              <Link href={supabaseConfigured ? "/auth/login" : "/setup"}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                {t.nav.signIn}
              </Link>
            </Button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCC8FA] bg-white text-[#292235] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#EADCF5] bg-white px-4 py-4 lg:hidden space-y-2"
        >
          <div className="grid grid-cols-2 gap-2">
            {[...publicLinks, ...opsLinks].map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-[#EDE1FF] text-[#452568]"
                      : "bg-[#FFF8FC] text-[#292235]"
                  )}
                >
                  <Icon className="h-4 w-4 text-[#6F45A8]" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="pt-2 border-t border-[#EADCF5] flex items-center justify-between">
            {userEmail ? (
              <>
                <span className="text-xs text-[#665B72] truncate max-w-[180px]">
                  {userEmail} ({userRole ?? "citizen"})
                </span>
                <Button type="button" size="sm" variant="outline" onClick={handleSignOut}>
                  {t.nav.signOut}
                </Button>
              </>
            ) : (
              <Button asChild size="sm" className="w-full">
                <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                  {t.nav.signIn}
                </Link>
              </Button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
