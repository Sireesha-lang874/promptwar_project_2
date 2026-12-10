import React, { Suspense } from "react";
import { getAuthSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { Navbar } from "@/components/layout/navbar";
import { SupabaseStatusBanner } from "@/components/layout/supabase-status-banner";
import { Footer } from "@/components/layout/footer";

async function DynamicHeader() {
  const session = await getAuthSession();
  return (
    <>
      <SupabaseStatusBanner supabaseConfigured={session.supabaseConfigured} />
      <Navbar
        userEmail={session.email}
        userRole={session.profile?.role ?? null}
        supabaseConfigured={session.supabaseConfigured}
      />
    </>
  );
}

function HeaderFallback() {
  const configured = isSupabaseConfigured();
  return (
    <>
      <SupabaseStatusBanner supabaseConfigured={configured} />
      <Navbar
        userEmail={null}
        userRole={null}
        supabaseConfigured={configured}
      />
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8FC] text-[#292235]">
      <Suspense fallback={<HeaderFallback />}>
        <DynamicHeader />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
