"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Leaf } from "lucide-react";

export default function SetupPage() {
  const [farmName, setFarmName] = useState("KY Farms");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ farmName }),
    });
    const json = await res.json();
    if (!res.ok) { setError(json.error ?? "Failed to create farm."); setLoading(false); return; }

    router.replace("/");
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
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#2F3A28]/60">First-time setup</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="bg-[#FFFDF8] rounded-2xl p-8 border border-[#2F3A28]/10">
          <h1 className="font-serif text-2xl text-[#10210F] mb-2">Create your farm</h1>
          <p className="text-sm text-[#2F3A28]/70 mb-6">
            Give your farm a name. Everyone you invite will share this same data.
          </p>

          <label className="block mb-5">
            <span className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
              Farm name
            </span>
            <input
              type="text"
              required
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:border-[#2F3A28] focus:outline-none text-[#10210F]"
            />
          </label>

          {error && <p className="text-sm text-[#A94E2D] mb-4">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-5 py-3 rounded-full bg-[#2F3A28] text-[#F7F5ED] font-medium text-sm tracking-wide hover:bg-[#10210F] active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create farm & continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
