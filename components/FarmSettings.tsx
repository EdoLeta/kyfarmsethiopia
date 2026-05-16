"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Btn, Field, Input, Modal } from "@/components/ui";
import { Settings, Check } from "lucide-react";

type Farm = {
  id: string;
  name: string;
};

export function FarmSettings({ farm }: { farm: Farm }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(farm.name);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const supabase = createClient();

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    await supabase.from("farms").update({ name: name.trim() }).eq("id", farm.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); setOpen(false); }, 800);
  }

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

        <div className="mb-4 space-y-2">
          <p className="text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 font-medium">App info</p>
          <div className="rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 divide-y divide-[#3d4a2a]/10">
            <div className="flex justify-between items-center px-4 py-3 text-sm">
              <span className="text-[#3d4a2a]/60">Currency</span>
              <span className="text-[#2d3820] font-medium">ETB — Ethiopian Birr</span>
            </div>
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
