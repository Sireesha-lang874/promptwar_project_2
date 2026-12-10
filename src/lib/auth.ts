import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile, UserRole } from "@/types/database";

export interface AuthSessionContext {
  supabaseConfigured: boolean;
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}

export async function getAuthSession(): Promise<AuthSessionContext> {
  await connection();
  if (!isSupabaseConfigured()) {
    return {
      supabaseConfigured: false,
      authenticated: false,
      userId: null,
      email: null,
      profile: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseConfigured: false,
      authenticated: false,
      userId: null,
      email: null,
      profile: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabaseConfigured: true,
      authenticated: false,
      userId: null,
      email: null,
      profile: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabaseConfigured: true,
    authenticated: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile | null) ?? null,
  };
}

export function hasRole(role: UserRole | undefined | null, allowed: UserRole[]): boolean {
  if (!role) return false;
  return allowed.includes(role);
}

export const RESPONDER_ROLES: UserRole[] = [
  "centre_manager",
  "dispatcher",
  "admin",
];

export const DISPATCHER_ROLES: UserRole[] = ["dispatcher", "admin"];
