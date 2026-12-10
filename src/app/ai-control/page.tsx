import { Suspense } from "react";
import { loadOperationalSnapshot } from "@/lib/data-loader";
import { AiControlClient } from "@/components/ai/ai-control-client";
import { Skeleton } from "@/components/ui/input";

async function AiControlLoader() {
  const snapshot = await loadOperationalSnapshot();
  return <AiControlClient snapshot={snapshot} />;
}

export default function AiControlPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <AiControlLoader />
    </Suspense>
  );
}
