export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
}

export function getSupabaseEnv(): SupabaseEnvConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !publishableKey) {
    return null;
  }

  return { url, publishableKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key ? key : null;
}

export function getAiProviderStatus() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());
  return {
    configured: hasGemini || hasOpenAI,
    provider: hasGemini ? "gemini" : hasOpenAI ? "openai" : "deterministic-rules-fallback",
  } as const;
}

export function getOsrmBaseUrl(): string {
  return process.env.NEXT_PUBLIC_OSRM_URL?.trim() || "https://router.project-osrm.org";
}
