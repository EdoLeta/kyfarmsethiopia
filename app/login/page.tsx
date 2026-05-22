"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Leaf, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

const GUEST_MODE = true; // set to false to hide the guest button

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
      } else {
        router.push("/");
        router.refresh();
      }
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
      } else {
        router.push("/");
        router.refresh();
      }
    }
  }

  async function handleGuest() {
    setGuestLoading(true);
    setError("");

    // Sign in anonymously — Supabase creates a temporary session
    const { data, error: authErr } = await supabase.auth.signInAnonymously();
    if (authErr || !data.user) {
      setError("Could not start guest session. Please try again.");
      setGuestLoading(false);
      return;
    }

    // Auto-create a demo farm for the guest
    const res = await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ farmName: "My Farm" }),
    });

    if (!res.ok) {
      setError("Could not create demo farm. Please try again.");
      setGuestLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-full bg-[#2F3A28] flex items-center justify-center">
            <Leaf size={20} className="text-[#F7F5ED]" />
          </div>
          <div>
            <p className="font-serif text-xl text-[#10210F] leading-none">KY Farms</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#2F3A28]/60">Field journal</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#FFFDF8] rounded-2xl p-8 border border-[#2F3A28]/10">
          <h1 className="font-serif text-2xl text-[#10210F] mb-6">
            {mode === "signin" ? "Sign in" : "Create account"}
          </h1>

          <label className="block mb-4">
            <span className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:border-[#2F3A28] focus:outline-none text-[#10210F] placeholder-[#2F3A28]/40"
            />
          </label>

          <label className="block mb-5">
            <span className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
              Password
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:border-[#2F3A28] focus:outline-none text-[#10210F] placeholder-[#2F3A28]/40"
            />
          </label>

          {error && (
            <p className="text-sm text-[#A94E2D] mb-4">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || guestLoading}
            className="w-full px-5 py-3 rounded-full bg-[#2F3A28] text-[#F7F5ED] font-medium text-sm tracking-wide hover:bg-[#10210F] active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? "…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>

          <p className="text-center text-sm text-[#2F3A28]/60 mt-5">
            {mode === "signin" ? "New to KY Farms? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}
              className="text-[#2F3A28] font-medium underline underline-offset-2"
            >
              {mode === "signin" ? "Create account" : "Sign in"}
            </button>
          </p>
        </form>

        {GUEST_MODE && (
          <div className="mt-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-[#2F3A28]/10" />
              <span className="text-xs text-[#2F3A28]/40 font-medium">or</span>
              <div className="flex-1 h-px bg-[#2F3A28]/10" />
            </div>
            <button
              onClick={handleGuest}
              disabled={guestLoading || loading}
              className="w-full px-5 py-3 rounded-full border border-[#2F3A28]/20 text-[#2F3A28] font-medium text-sm tracking-wide hover:bg-[#2F3A28]/5 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <UserRound size={16} />
              {guestLoading ? "Setting up…" : "Continue without account"}
            </button>
            <p className="text-center text-xs text-[#2F3A28]/40 mt-2">
              No sign-up needed — explore with a temporary account
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
