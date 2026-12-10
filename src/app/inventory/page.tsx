import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { Skeleton } from "@/components/ui/input";

async function InventoryLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <InventoryClient snapshot={snapshot} />;
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <InventoryLoader />
    </Suspense>
  );
}
