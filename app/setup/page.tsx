"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Leaf } from "lucide-react";

export default function SetupPage() {
  const [farmName, setFarmName] = useState("KY Farms");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const supabase = createClient();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError("Not signed in."); setLoading(false); return; }

    const { data: farm, error: farmErr } = await supabase
      .from("farms")
      .insert({ name: farmName })
      .select()
      .single();

    if (farmErr || !farm) { setError(farmErr?.message ?? "Failed to create farm."); setLoading(false); return; }

    const { error: memberErr } = await supabase
      .from("farm_members")
      .insert({ farm_id: farm.id, user_id: user.id, role: "owner" });

    if (memberErr) { setError(memberErr.message); setLoading(false); return; }

    router.replace("/");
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
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#3d4a2a]/60">First-time setup</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="bg-[#faf6ea] rounded-2xl p-8 border border-[#3d4a2a]/10">
          <h1 className="font-serif text-2xl text-[#2d3820] mb-2">Create your farm</h1>
          <p className="text-sm text-[#3d4a2a]/70 mb-6">
            Give your farm a name. Everyone you invite will share this same data.
          </p>

          <label className="block mb-5">
            <span className="block text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 mb-1.5 font-medium">
              Farm name
            </span>
            <input
              type="text"
              required
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:border-[#3d4a2a] focus:outline-none text-[#2d3820]"
            />
          </label>

          {error && <p className="text-sm text-[#a04030] mb-4">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-5 py-3 rounded-full bg-[#3d4a2a] text-[#f5efe0] font-medium text-sm tracking-wide hover:bg-[#2d3820] active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create farm & continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
