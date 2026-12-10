import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { CentresClient } from "@/components/centres/centres-client";
import { Skeleton } from "@/components/ui/input";

async function CentresLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <CentresClient snapshot={snapshot} />;
}

export default function CentresPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <CentresLoader />
    </Suspense>
  );
}
