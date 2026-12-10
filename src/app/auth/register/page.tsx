"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, UserPlus } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const supabaseConfigured = isSupabaseConfigured();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase is not configured yet.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/portal`,
        },
      });
      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setErrorMsg("An account with this email already exists. Please sign in instead.");
        } else {
          setErrorMsg(error.message);
        }
      } else if (data.user && data.session) {
        setSuccessMsg("Account created and signed in!");
      } else {
        setSuccessMsg(
          "Registration submitted! Please check your email inbox and click the verification link before signing in."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEAF3] text-[#6F45A8]">
            <UserPlus className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">Create Citizen Account</CardTitle>
          <CardDescription>
            Register to track your emergency requests, receive updates, or apply
            to serve as a verified volunteer.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!supabaseConfigured && (
            <div className="rounded-xl border border-[#DCC8FA] bg-[#FCEAF3] p-4 text-xs text-[#292235]">
              Supabase is not connected yet. See{" "}
              <Link href="/setup" className="font-semibold text-[#6F45A8] underline">
                Setup Guide
              </Link>{" "}
              to connect your project URL and publishable key.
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

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] p-3 text-xs text-[#146C43]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-xs font-semibold text-[#292235]">
                Full Name
              </label>
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ananya Sharma"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="text-xs font-semibold text-[#292235]">
                Email Address
              </label>
              <Input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="text-xs font-semibold text-[#292235]">
                Password (min. 8 characters)
              </label>
              <Input
                id="reg-password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <p className="rounded-xl bg-[#FFF8FC] border border-[#EADCF5] p-3 text-xs text-[#665B72]">
              Security note: Public registration always creates a{" "}
              <strong>Citizen</strong> account enforced by database triggers and
              Row Level Security. Privileged roles cannot be self-assigned.
            </p>

            <Button
              type="submit"
              className="w-full"
              disabled={loading || !supabaseConfigured}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </Button>
          </form>

          <p className="text-center text-xs text-[#665B72]">
            Already registered?{" "}
            <Link href="/auth/login" className="font-semibold text-[#6F45A8] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
