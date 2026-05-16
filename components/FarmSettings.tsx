"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Btn, Field, Input, Modal } from "@/components/ui";
import { Settings, Check } from "lucide-react";

type Farm = {
  id: string;
  name: string;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
};

export function FarmSettings({ farm }: { farm: Farm }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    instagram: farm.instagram ?? "",
    facebook: farm.facebook ?? "",
    tiktok: farm.tiktok ?? "",
  });
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const f = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  async function save() {
    setSaving(true);
    await supabase.from("farms").update({
      instagram: form.instagram || null,
      facebook: form.facebook || null,
      tiktok: form.tiktok || null,
    }).eq("id", farm.id);
    setSaving(false);
    setOpen(false);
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

      <Modal open={open} onClose={() => setOpen(false)} title="Farm settings">
        <p className="text-sm text-[#3d4a2a]/60 -mt-2 mb-4">Add your social media links to share with the team.</p>
        <Field label="Instagram">
          <Input
            value={form.instagram}
            onChange={(e) => f("instagram", e.target.value)}
            placeholder="https://instagram.com/kyfarms"
          />
        </Field>
        <Field label="Facebook">
          <Input
            value={form.facebook}
            onChange={(e) => f("facebook", e.target.value)}
            placeholder="https://facebook.com/kyfarms"
          />
        </Field>
        <Field label="TikTok">
          <Input
            value={form.tiktok}
            onChange={(e) => f("tiktok", e.target.value)}
            placeholder="https://tiktok.com/@kyfarms"
          />
        </Field>
        <Btn onClick={save} disabled={saving} className="w-full justify-center mt-2">
          <Check size={18} /> {saving ? "Saving…" : "Save"}
        </Btn>
      </Modal>
    </>
  );
}
