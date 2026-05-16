"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Field, Input, Modal } from "@/components/ui";
import { Settings, Check, LogOut } from "lucide-react";
import { useCurrency, type Currency } from "@/lib/CurrencyContext";

export function FarmSettings({ userName, farmId, farmName }: { userName: string; farmId: string; farmName: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(userName);
  const [farm, setFarm] = useState(farmName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { currency, setCurrency, rate, rateLoading, rateUpdatedAt } = useCurrency();
  const supabase = createClient();
  const router = useRouter();

  async function save() {
    setSaving(true);
    await Promise.all([
      supabase.auth.updateUser({ data: { display_name: name.trim() } }),
      farm.trim() && supabase.from("farms").update({ name: farm.trim() }).eq("id", farmId),
    ]);
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); setOpen(false); router.refresh(); }, 800);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const rateLabel = rate
    ? `1 USD = ${rate.toFixed(2)} ETB`
    : rateLoading ? "Fetching rate…" : "Rate unavailable";

  const rateAge = rateUpdatedAt
    ? `Updated ${rateUpdatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    : null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Settings"
        className="p-2 rounded-full hover:bg-[#3d4a2a]/10 transition-colors text-[#3d4a2a]/50"
      >
        <Settings size={18} />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Settings">
        <Field label="Your name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Edo"
            maxLength={60}
          />
        </Field>

        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 font-medium mb-1.5">Currency</p>
          <div className="flex gap-2 bg-[#e8dfc8] p-1 rounded-full mb-2">
            {(["ETB", "USD"] as Currency[]).map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${
                  currency === c ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"
                }`}
              >
                {c === "ETB" ? "ETB — Birr" : "USD — Dollar"}
              </button>
            ))}
          </div>
          {currency === "USD" && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/10">
              <span className="text-sm text-[#2d3820] font-medium">{rateLabel}</span>
              {rateAge && <span className="text-xs text-[#3d4a2a]/50">{rateAge}</span>}
            </div>
          )}
        </div>

        <Field label="Farm name">
          <Input
            value={farm}
            onChange={(e) => setFarm(e.target.value)}
            placeholder="e.g. KY Farms"
            maxLength={60}
          />
        </Field>

        <Btn onClick={save} disabled={saving} className="w-full justify-center">
          <Check size={18} /> {saved ? "Saved!" : saving ? "Saving…" : "Save"}
        </Btn>

        <button
          onClick={signOut}
          className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-medium text-[#a04030] hover:bg-[#a04030]/8 transition-colors"
        >
          <LogOut size={16} /> Sign out
        </button>
      </Modal>
    </>
  );
}
