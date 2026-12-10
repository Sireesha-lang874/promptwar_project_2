import type { Metadata } from "next";
import "./globals.css";
import { AppPreferencesProvider } from "@/components/providers/app-preferences-provider";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "ResQFlow AI — Autonomous Emergency Response & Humanitarian Logistics",
  description:
    "Intelligent disaster-response coordination connecting affected citizens, relief supplies, vehicles, volunteers, and safe delivery operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FFF8FC] text-[#292235]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#6F45A8] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <AppPreferencesProvider>
          <AppShell>{children}</AppShell>
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
