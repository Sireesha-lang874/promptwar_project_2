import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#EADCF5] bg-white/80 py-10 text-sm text-[#665B72]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-2 md:col-span-2">
            <div className="flex items-center gap-2 text-base font-bold text-[#292235]">
              <ShieldCheck className="h-5 w-5 text-[#6F45A8]" aria-hidden="true" />
              ResQFlow AI
            </div>
            <p className="max-w-md leading-relaxed">
              Humanitarian emergency coordination and autonomous logistics
              decision-support. Designed with deterministic safety guardrails,
              transparent AI reasoning, and accessible multilingual support.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-[#292235]">Citizen Access</h4>
            <ul className="space-y-1.5">
              <li>
                <Link href="/request" className="hover:text-[#6F45A8]">
                  Request Emergency Help
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#6F45A8]">
                  Track Request Status
                </Link>
              </li>
              <li>
                <Link href="/centres" className="hover:text-[#6F45A8]">
                  Relief Centres & Shelters
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-[#292235]">Operations</h4>
            <ul className="space-y-1.5">
              <li>
                <Link href="/dashboard" className="hover:text-[#6F45A8]">
                  Command Dashboard
                </Link>
              </li>
              <li>
                <Link href="/ai-control" className="hover:text-[#6F45A8]">
                  AI Swarm Control
                </Link>
              </li>
              <li>
                <Link href="/setup" className="hover:text-[#6F45A8]">
                  Supabase & Env Setup
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-[#EADCF5] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <span>
            ResQFlow AI does not replace official emergency services (112 / 911).
          </span>
          <span>Languages: English · తెలుగు · हिन्दी</span>
        </div>
      </div>
    </footer>
  );
}
