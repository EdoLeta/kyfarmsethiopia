"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { today, daysBetween } from "@/lib/dates";
import { Plus, Weight, TrendingUp, Check, Trash2, Beef, ChevronRight, Ruler } from "lucide-react";
import { offlineInsert } from "@/lib/offlineQueue";
import { useLanguage } from "@/lib/LanguageContext";

type Animal = {
  id: string;
  tag: string;
  breed: string | null;
  purchased: string | null;
  purchase_weight: number | null;
  purchase_cost: number | null;
  current_weight: number | null;
  target_weight: number | null;
  health_status: string | null;
  notes: string | null;
  photo_url: string | null;
};

type WeightLog = {
  id: string;
  livestock_id: string;
  date: string;
  weight: number;
};

const emptyAnimal = () => ({ tag: "", breed: "Ox", purchased: today(), purchase_weight: "", purchase_cost: "", current_weight: "", target_weight: "", health_status: "Healthy", notes: "", photo_url: null as string | null });

export function LivestockClient({ farmId, livestock: initial, weightLogs: initialLogs, autoOpen }: { farmId: string; livestock: Animal[]; weightLogs: WeightLog[]; autoOpen?: string }) {
  const [livestock, setLivestock] = useState(initial);
  const [weightLogs, setWeightLogs] = useState(initialLogs);
  const [editing, setEditing] = useState<string | null>(null);
  const [weightAnimal, setWeightAnimal] = useState<Animal | null>(null);
  const [form, setForm] = useState<ReturnType<typeof emptyAnimal>>(emptyAnimal());
  const [weightForm, setWeightForm] = useState({ date: today(), weight: "" });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();

  const f = (k: string, v: string | null) => setForm((p) => ({ ...p, [k]: v }));
  const close = () => { setEditing(null); setErrors({}); };

  function openNew() { setForm(emptyAnimal()); setErrors({}); setEditing("new"); }

  useEffect(() => { if (autoOpen === "new") openNew(); }, []);

  function openEdit(a: Animal) {
    setForm({
      tag: a.tag, breed: a.breed ?? "Ox", purchased: a.purchased ?? today(),
      purchase_weight: String(a.purchase_weight ?? ""), purchase_cost: String(a.purchase_cost ?? ""),
      current_weight: String(a.current_weight ?? ""), target_weight: String(a.target_weight ?? ""),
      health_status: a.health_status ?? "Healthy", notes: a.notes ?? "", photo_url: a.photo_url,
    });
    setEditing(a.id);
  }

  async function saveAnimal() {
    const errs: Record<string, string> = {};
    if (!form.tag) errs.tag = t.forms.errors.tagRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    const payload = {
      tag: form.tag, breed: form.breed || null, purchased: form.purchased || null,
      purchase_weight: form.purchase_weight ? Number(form.purchase_weight) : null,
      purchase_cost: form.purchase_cost ? Number(form.purchase_cost) : null,
      current_weight: form.current_weight ? Number(form.current_weight) : null,
      target_weight: form.target_weight ? Number(form.target_weight) : null,
      health_status: form.health_status || null,
      notes: form.notes || null,
      photo_url: form.photo_url,
    };
    if (editing === "new") {
      const { data, error, queued } = await offlineInsert<Animal>(supabase, "livestock", { ...payload, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setLivestock((p) => [...p, data]);
      if (!queued) router.refresh();
      setSaving(false); close(); return;
    } else {
      const { data, error } = await supabase.from("livestock").update(payload).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setLivestock((p) => p.map((a) => a.id === editing ? data : a));
    }
    setSaving(false);
    close();
    router.refresh();
  }

  async function removeAnimal(id: string) {
    await supabase.from("livestock").delete().eq("id", id);
    setLivestock((p) => p.filter((a) => a.id !== id));
    close();
  }

  async function saveWeight() {
    if (!weightForm.weight || !weightAnimal) return;
    if (Number(weightForm.weight) <= 0) return;
    setSaving(true);
    const { data, queued: wQueued } = await offlineInsert<WeightLog>(supabase, "weight_logs", {
      livestock_id: weightAnimal.id,
      farm_id: farmId,
      date: weightForm.date,
      weight: Number(weightForm.weight),
    });
    if (data) setWeightLogs((p) => [...p, data]);
    await supabase.from("livestock").update({ current_weight: Number(weightForm.weight) }).eq("id", weightAnimal.id);
    setLivestock((p) => p.map((a) => a.id === weightAnimal.id ? { ...a, current_weight: Number(weightForm.weight) } : a));
    setWeightForm({ date: today(), weight: "" });
    setWeightAnimal(null);
    setSaving(false);
    if (!wQueued) router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-[#2d3820]">{t.livestock.title}</h1>
        <Btn onClick={openNew}><Plus size={18} /> {t.forms.newAnimal}</Btn>
      </div>

      {/* Fattening tracker shortcut */}
      <Link href="/fattening">
        <Card className="!py-3 flex items-center justify-between cursor-pointer hover:bg-[#f0ead8] transition-colors">
          <div className="flex items-center gap-2.5">
            <Ruler size={16} className="text-[#6b8c3a]" />
            <span className="text-sm font-medium text-[#2d3820]">{t.fattening.fatteningTracker}</span>
          </div>
          <ChevronRight size={16} className="text-[#3d4a2a]/40" />
        </Card>
      </Link>

      {livestock.length === 0 && (
        <Empty
          icon={Beef}
          message={t.livestock.emptyMessage}
          primaryAction={{ label: t.forms.newAnimal, onClick: openNew }}
        />
      )}

      <div className="space-y-3">
        {livestock.map((a) => {
          const gain = (a.current_weight ?? 0) - (a.purchase_weight ?? 0);
          const days = a.purchased ? (daysBetween(a.purchased, today()) || 1) : 1;
          const adg = (gain / days).toFixed(2);
          const progress = a.target_weight ? Math.min(100, ((a.current_weight ?? 0) / a.target_weight) * 100) : 0;
          return (
            <Card key={a.id}>
              <div className="flex items-start gap-3 mb-3">
                {a.photo_url && (
                  <img src={a.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 flex items-start justify-between gap-3">
                  <div onClick={() => openEdit(a)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openEdit(a); }} role="button" tabIndex={0} aria-label={`Edit ${a.tag}`} className="flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b8c3a] rounded-lg">
                    <h3 className="font-serif text-xl text-[#2d3820]">
                      {a.tag} <span className="font-sans text-sm text-[#3d4a2a]/60 font-normal">· {a.breed}</span>
                    </h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3d4a2a]/70 mt-1">
                      <span className="inline-flex items-center gap-1"><Weight size={13} /> {a.current_weight ?? "—"} kg → {a.target_weight ?? "—"} kg</span>
                      <span className="inline-flex items-center gap-1"><TrendingUp size={13} /> {adg} {t.livestock.kgDayAvg}</span>
                    </div>
                  </div>
                  <Btn variant="soft" aria-label={`Log weight for ${a.tag}`} onClick={() => { setWeightAnimal(a); setWeightForm({ date: today(), weight: "" }); }} className="!px-3 !py-2">
                    <Weight size={16} />
                  </Btn>
                </div>
              </div>
              <div className="h-2 bg-[#e8dfc8] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#6b8c3a] to-[#a0b860] rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex justify-between text-xs text-[#3d4a2a]/60 mt-1.5">
                <span>{progress.toFixed(0)}{t.livestock.toTarget}</span>
                <span>{t.livestock.kgIn(gain.toFixed(1), days)}</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={close} title={editing === "new" ? t.forms.newAnimal : t.forms.editAnimal}>
        <Field label={t.forms.photo}>
          <PhotoUpload farmId={farmId} entity="livestock" value={form.photo_url} onChange={(url) => f("photo_url", url)} />
        </Field>
        <Field label={t.livestock.animalType}>
          <Select value={form.breed ?? "Ox"} onChange={(e) => f("breed", e.target.value)}>
            <option value="Ox">{t.livestock.animalOx}</option>
            <option value="Cow">{t.livestock.animalCow}</option>
            <option value="Sheep">{t.livestock.animalSheep}</option>
            <option value="Goat">{t.livestock.animalGoat}</option>
            <option value="Other">{t.livestock.animalOther}</option>
          </Select>
        </Field>
        <Field label={t.livestock.nameOrId} required error={errors.tag}><Input value={form.tag} onChange={(e) => f("tag", e.target.value)} placeholder="e.g. C-106" maxLength={50} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.livestock.purchaseDate}><Input type="date" value={form.purchased} onChange={(e) => f("purchased", e.target.value)} /></Field>
          <Field label={t.livestock.purchasePrice}><Input type="number" min="0" step="0.01" value={form.purchase_cost} onChange={(e) => f("purchase_cost", e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.livestock.estimatedWeight}><Input type="number" min="0" step="0.1" value={form.purchase_weight} onChange={(e) => f("purchase_weight", e.target.value)} /></Field>
          <Field label={t.livestock.targetWeight}><Input type="number" min="1" step="0.1" value={form.target_weight} onChange={(e) => f("target_weight", e.target.value)} /></Field>
        </div>
        <Field label={t.livestock.healthStatus}>
          <Select value={form.health_status ?? "Healthy"} onChange={(e) => f("health_status", e.target.value)}>
            <option value="Healthy">{t.livestock.healthHealthy}</option>
            <option value="Under Observation">{t.livestock.healthObservation}</option>
            <option value="Sick">{t.livestock.healthSick}</option>
          </Select>
        </Field>
        <Field label={t.forms.notes}><Textarea value={form.notes} onChange={(e) => f("notes", e.target.value)} maxLength={500} /></Field>
        {errors._ && <p className="text-sm text-[#a04030] -mt-2 mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveAnimal} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => removeAnimal(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      <Modal open={!!weightAnimal} onClose={() => setWeightAnimal(null)} title={weightAnimal ? t.livestock.logWeightTitle(weightAnimal.tag) : ""}>
        <Field label={t.forms.date}><Input type="date" value={weightForm.date} onChange={(e) => setWeightForm((p) => ({ ...p, date: e.target.value }))} /></Field>
        <Field label={t.livestock.weightKg}><Input type="number" min="1" step="0.1" value={weightForm.weight} onChange={(e) => setWeightForm((p) => ({ ...p, weight: e.target.value }))} placeholder="385" /></Field>
        <Btn onClick={saveWeight} disabled={saving} className="w-full justify-center mt-2"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
      </Modal>
    </div>
  );
}
