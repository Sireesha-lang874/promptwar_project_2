"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your credentials or use 'Forgot password?' below.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email address first using the confirmation link sent to your inbox.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  return message;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/portal";
  const initialError = searchParams.get("error");
  const supabaseConfigured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY first."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
        } else {
          setInfoMsg(
            "If an account exists for that email, a password reset link has been sent to your inbox."
          );
        }
      } else {
        if (password.length < 6) {
          setErrorMsg("Password must be at least 6 characters.");
          return;
        }
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(formatAuthError(error.message));
        } else {
          router.push(nextPath.startsWith("/") ? nextPath : "/portal");
          router.refresh();
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) setErrorMsg(formatAuthError(error.message));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="bg-white">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE1FF] text-[#6F45A8]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">
            {mode === "login" ? "Sign in to ResQFlow AI" : "Reset Password"}
          </CardTitle>
          <CardDescription>
            Role-based access for Citizens, Volunteers, Centre Managers,
            Dispatchers, and Administrators.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!supabaseConfigured && (
            <div className="rounded-xl border border-[#DCC8FA] bg-[#FCEAF3] p-4 text-xs text-[#292235] space-y-2">
              <p className="font-semibold">Supabase Connection Pending</p>
              <p>
                Authentication requires a connected Supabase project. We never use
                fake logins. Connect your URL and publishable key, or inspect the{" "}
                <Link href="/setup" className="font-semibold text-[#6F45A8] underline">
                  Setup Guide
                </Link>
                .
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] p-3 text-xs text-[#146C43]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-[#292235]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#665B72]" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="responder@example.org"
                  className="pl-10"
                />
              </div>
            </div>

            {mode === "login" && (
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-semibold text-[#292235]">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-[#665B72]" />
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !supabaseConfigured}
            >
              {loading
                ? "Processing..."
                : mode === "login"
                  ? "Sign In"
                  : "Send Reset Email"}
            </Button>
          </form>

          {mode === "login" && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
              disabled={!supabaseConfigured}
            >
              Continue with Google
            </Button>
          )}

          <div className="flex items-center justify-between pt-2 text-xs text-[#665B72]">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "reset" : "login");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="font-semibold text-[#6F45A8] hover:underline"
            >
              {mode === "login" ? "Forgot password?" : "Back to Sign In"}
            </button>
            <Link href="/auth/register" className="font-semibold text-[#6F45A8] hover:underline">
              Create account
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#665B72]">Loading sign in...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
