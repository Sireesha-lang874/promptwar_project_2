"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/env";

let cachedClient: ReturnType<typeof createBrowserClient> | null = null;

export function createBrowserSupabaseClient() {
  const env = getSupabaseEnv();
  if (!env) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createBrowserClient(env.url, env.publishableKey);
  }

  return cachedClient;
}
