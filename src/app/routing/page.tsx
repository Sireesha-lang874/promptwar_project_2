import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { RoutingClient } from "@/components/routing/routing-client";
import { Skeleton } from "@/components/ui/input";

async function RoutingLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <RoutingClient snapshot={snapshot} />;
}

export default function RoutingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <RoutingLoader />
    </Suspense>
  );
}
