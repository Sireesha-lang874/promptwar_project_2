import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { VolunteersClient } from "@/components/volunteers/volunteers-client";
import { Skeleton } from "@/components/ui/input";

async function VolunteersLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <VolunteersClient snapshot={snapshot} />;
}

export default function VolunteersPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <VolunteersLoader />
    </Suspense>
  );
}
