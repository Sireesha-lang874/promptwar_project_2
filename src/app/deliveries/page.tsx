import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { DeliveriesClient } from "@/components/deliveries/deliveries-client";
import { Skeleton } from "@/components/ui/input";

async function DeliveriesLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <DeliveriesClient snapshot={snapshot} />;
}

export default function DeliveriesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <DeliveriesLoader />
    </Suspense>
  );
}
