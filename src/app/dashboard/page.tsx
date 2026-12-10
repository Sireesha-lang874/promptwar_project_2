import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { CommandDashboardClient } from "@/components/dashboard/command-dashboard-client";
import { Skeleton } from "@/components/ui/input";

async function DashboardLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <CommandDashboardClient snapshot={snapshot} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 space-y-4">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
