"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { today, daysBetween, fmtDate } from "@/lib/dates";
import { Plus, Package, MapPin, Calendar, Leaf, Check, Trash2 } from "lucide-react";

type Seedling = {
  id: string;
  variety: string;
  qty: number;
  sown: string | null;
  ready: string | null;
  location: string | null;
  notes: string | null;
  photo_url: string | null;
};

type Form = Omit<Seedling, "id">;

const emptyForm = (): Form => ({
  variety: "", qty: 0, sown: today(), ready: "", location: "", notes: "", photo_url: null,
});

export function SeedlingsClient({ farmId, seedlings: initial }: { farmId: string; seedlings: Seedling[] }) {
  const [seedlings, setSeedlings] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();

  const openNew = () => { setForm(emptyForm()); setErrors({}); setEditing("new"); };
  const openEdit = (s: Seedling) => {
    setForm({ variety: s.variety, qty: s.qty, sown: s.sown, ready: s.ready, location: s.location, notes: s.notes, photo_url: s.photo_url });
    setErrors({});
    setEditing(s.id);
  };
  const close = () => { setEditing(null); setErrors({}); };
  const f = (k: keyof Form, v: string | number | null) => setForm((p) => ({ ...p, [k]: v }));

  async function save() {
    const errs: Record<string, string> = {};
    if (!form.variety) errs.variety = "Plant variety is required";
    if (!form.qty) errs.qty = "Quantity is required";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    if (editing === "new") {
      const { data, error } = await supabase.from("seedlings").insert({ ...form, farm_id: farmId }).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setSeedlings((p) => [...p, data]);
    } else {
      const { data, error } = await supabase.from("seedlings").update(form).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setSeedlings((p) => p.map((s) => s.id === editing ? data : s));
    }
    setSaving(false);
    close();
    router.refresh();
  }

  async function remove(id: string) {
    await supabase.from("seedlings").delete().eq("id", id);
    setSeedlings((p) => p.filter((s) => s.id !== id));
    close();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl text-[#2d3820]">Seedlings</h1>
          <p className="text-sm text-[#3d4a2a]/70 mt-1">For mom — tap any plant to edit, or add a new batch</p>
        </div>
        <Btn onClick={openNew}><Plus size={18} /> Add</Btn>
      </div>

      {seedlings.length === 0 && (
        <Empty icon={Leaf} message='No seedlings yet. Tap "Add" to register the first batch.' />
      )}

      <div className="space-y-3">
        {seedlings.map((s) => {
          const days = s.ready ? daysBetween(today(), s.ready) : null;
          const status = days === null ? "No date" : days < 0 ? "Ready now" : days === 0 ? "Ready today" : `${days}d to ready`;
          const isReady = days !== null && days <= 7;
          return (
            <Card key={s.id} onClick={() => openEdit(s)}>
              <div className="flex items-start gap-3">
                {s.photo_url && (
                  <img src={s.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-xl text-[#2d3820]">{s.variety}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3d4a2a]/70 mt-1">
                      <span className="inline-flex items-center gap-1"><Package size={13} /> {s.qty} plants</span>
                      {s.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {s.location}</span>}
                      {s.sown && <span className="inline-flex items-center gap-1"><Calendar size={13} /> sown {fmtDate(s.sown)}</span>}
                    </div>
                    {s.notes && <p className="text-xs text-[#3d4a2a]/60 mt-2 italic">&ldquo;{s.notes}&rdquo;</p>}
                  </div>
                  <div className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${isReady ? "bg-[#6b8c3a] text-[#f5efe0]" : "bg-[#e8dfc8] text-[#3d4a2a]"}`}>
                    {status}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={close} title={editing === "new" ? "New seedling batch" : "Edit batch"}>
        <Field label="Photo">
          <PhotoUpload farmId={farmId} entity="seedlings" value={form.photo_url} onChange={(url) => f("photo_url", url)} />
        </Field>
        <Field label="Plant variety" required error={errors.variety}>
          <Input value={form.variety} onChange={(e) => f("variety", e.target.value)} placeholder="e.g. Roma Tomato" />
        </Field>
        <Field label="Quantity" required error={errors.qty}>
          <Input type="number" value={form.qty || ""} onChange={(e) => f("qty", Number(e.target.value))} placeholder="48" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sown date"><Input type="date" value={form.sown ?? ""} onChange={(e) => f("sown", e.target.value)} /></Field>
          <Field label="Ready date"><Input type="date" value={form.ready ?? ""} onChange={(e) => f("ready", e.target.value)} /></Field>
        </div>
        <Field label="Location">
          <Input value={form.location ?? ""} onChange={(e) => f("location", e.target.value)} placeholder="Bench A, greenhouse..." />
        </Field>
        <Field label="Notes">
          <Textarea value={form.notes ?? ""} onChange={(e) => f("notes", e.target.value)} placeholder="Anything to remember..." />
        </Field>
        {errors._ && <p className="text-sm text-[#a04030] -mt-2 mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={save} disabled={saving} className="flex-1 justify-center">
            <Check size={18} /> {saving ? "Saving…" : "Save"}
          </Btn>
          {editing !== "new" && (
            <Btn variant="danger" onClick={() => remove(editing!)}><Trash2 size={18} /></Btn>
          )}
        </div>
      </Modal>
    </div>
  );
}
