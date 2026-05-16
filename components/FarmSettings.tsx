"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Btn, Field, Input, Modal } from "@/components/ui";
import { Settings, Check } from "lucide-react";
import { useCurrency, type Currency } from "@/lib/CurrencyContext";

type Farm = {
  id: string;
  name: string;
};

export function FarmSettings({ farm }: { farm: Farm }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(farm.name);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { currency, setCurrency, rate, rateLoading, rateUpdatedAt } = useCurrency();
  const supabase = createClient();

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    await supabase.from("farms").update({ name: name.trim() }).eq("id", farm.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); setOpen(false); }, 800);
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
        aria-label="Farm settings"
        className="p-2 rounded-full hover:bg-[#3d4a2a]/10 transition-colors text-[#3d4a2a]/50"
      >
        <Settings size={18} />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Settings">
        <Field label="Farm name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="KY Farms"
            maxLength={80}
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

        <div className="mb-4 space-y-2">
          <p className="text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 font-medium">App info</p>
          <div className="rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 divide-y divide-[#3d4a2a]/10">
            <div className="flex justify-between items-center px-4 py-3 text-sm">
              <span className="text-[#3d4a2a]/60">Weight unit</span>
              <span className="text-[#2d3820] font-medium">Kilograms (kg)</span>
            </div>
            <div className="flex justify-between items-center px-4 py-3 text-sm">
              <span className="text-[#3d4a2a]/60">Members</span>
              <span className="text-[#2d3820] font-medium">4 (family)</span>
            </div>
          </div>
        </div>

        <Btn onClick={save} disabled={saving || !name.trim()} className="w-full justify-center">
          <Check size={18} /> {saved ? "Saved!" : saving ? "Saving…" : "Save"}
        </Btn>
      </Modal>
    </>
  );
}
