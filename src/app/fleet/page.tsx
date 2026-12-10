import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { FleetClient } from "@/components/fleet/fleet-client";
import { Skeleton } from "@/components/ui/input";

async function FleetLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <FleetClient snapshot={snapshot} />;
}

export default function FleetPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <FleetLoader />
    </Suspense>
  );
}
