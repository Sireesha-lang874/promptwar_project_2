import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { AlertsClient } from "@/components/alerts/alerts-client";
import { Skeleton } from "@/components/ui/input";

async function AlertsLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <AlertsClient snapshot={snapshot} />;
}

export default function AlertsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <AlertsLoader />
    </Suspense>
  );
}
