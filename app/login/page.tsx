"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Leaf } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-full bg-[#3d4a2a] flex items-center justify-center">
            <Leaf size={20} className="text-[#f5efe0]" />
          </div>
          <div>
            <p className="font-serif text-xl text-[#2d3820] leading-none">KY Farms</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#3d4a2a]/60">Field journal</p>
          </div>
        </div>

        {sent ? (
          <div className="bg-[#faf6ea] rounded-2xl p-8 border border-[#3d4a2a]/10 text-center">
            <p className="font-serif text-2xl text-[#2d3820] mb-3">Check your email</p>
            <p className="text-sm text-[#3d4a2a]/70">
              We sent a sign-in link to <strong>{email}</strong>. Tap it to open the app.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-[#faf6ea] rounded-2xl p-8 border border-[#3d4a2a]/10">
            <h1 className="font-serif text-2xl text-[#2d3820] mb-2">Sign in</h1>
            <p className="text-sm text-[#3d4a2a]/70 mb-6">
              Enter your email and we&apos;ll send you a sign-in link — no password needed.
            </p>

            <label className="block mb-5">
              <span className="block text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 mb-1.5 font-medium">
                Email address
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:border-[#3d4a2a] focus:outline-none text-[#2d3820] placeholder-[#3d4a2a]/40"
              />
            </label>

            {error && (
              <p className="text-sm text-[#a04030] mb-4">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full px-5 py-3 rounded-full bg-[#3d4a2a] text-[#f5efe0] font-medium text-sm tracking-wide hover:bg-[#2d3820] active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send sign-in link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
