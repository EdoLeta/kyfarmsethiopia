"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { today, daysBetween, fmtDate } from "@/lib/dates";
import { Plus, Weight, TrendingUp, Check, Trash2, Beef, Ruler } from "lucide-react";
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

type OxMeasurement = {
  id: string;
  livestock_id: string;
  date: string;
  heart_girth: number;
  body_length: number;
  unit: string;
  feed_notes: string | null;
  appetite: string | null;
  health_notes: string | null;
  photo_url: string | null;
  photo_category: string | null;
};

function estimateWeight(heartGirth: number, bodyLength: number, unit: "cm" | "in") {
  const hg = unit === "cm" ? heartGirth / 2.54 : heartGirth;
  const bl = unit === "cm" ? bodyLength / 2.54 : bodyLength;
  const lb = (hg * hg * bl) / 300;
  const kg = lb / 2.205;
  return { lb: Math.round(lb), kg: Math.round(kg * 10) / 10 };
}

const emptyAnimal = () => ({ tag: "", breed: "Ox", purchased: today(), purchase_weight: "", purchase_cost: "", current_weight: "", target_weight: "", health_status: "Healthy", notes: "", photo_url: null as string | null });

const emptyMeas = () => ({
  date: today(),
  heart_girth: "",
  body_length: "",
  unit: "cm" as "cm" | "in",
  feed_notes: "",
  appetite: "Normal",
  health_notes: "",
  photo_url: null as string | null,
  photo_category: "Side",
});

export function LivestockClient({
  farmId,
  livestock: initial,
  weightLogs: initialLogs,
  measurements: initialMeas,
  autoOpen,
}: {
  farmId: string;
  livestock: Animal[];
  weightLogs: WeightLog[];
  measurements: OxMeasurement[];
  autoOpen?: string;
}) {
  const [livestock, setLivestock] = useState(initial);
  const [weightLogs, setWeightLogs] = useState(initialLogs);
  const [measurements, setMeasurements] = useState(initialMeas);
  const [editing, setEditing] = useState<string | null>(null);
  const [weightAnimal, setWeightAnimal] = useState<Animal | null>(null);
  const [weightHistAnimal, setWeightHistAnimal] = useState<Animal | null>(null);
  const [measAnimal, setMeasAnimal] = useState<Animal | null>(null);
  const [measEditing, setMeasEditing] = useState<string | null>(null); // meas id | "new" | null
  const [form, setForm] = useState<ReturnType<typeof emptyAnimal>>(emptyAnimal());
  const [weightForm, setWeightForm] = useState({ date: today(), weight: "" });
  const [measForm, setMeasForm] = useState(emptyMeas());
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();

  const f = (k: string, v: string | null) => setForm((p) => ({ ...p, [k]: v }));
  const mf = (k: string, v: string | null) => setMeasForm((p) => ({ ...p, [k]: v }));
  const close = () => { setEditing(null); setErrors({}); };
  const closeMeas = () => { setMeasEditing(null); setErrors({}); };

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
    // keep weightHistAnimal open so user can see the updated history
    setSaving(false);
    if (!wQueued) router.refresh();
  }

  // --- Tape measurements ---
  function openNewMeas() { setMeasForm(emptyMeas()); setErrors({}); setMeasEditing("new"); }
  function openEditMeas(m: OxMeasurement) {
    setMeasForm({
      date: m.date,
      heart_girth: String(m.heart_girth),
      body_length: String(m.body_length),
      unit: m.unit as "cm" | "in",
      feed_notes: m.feed_notes ?? "",
      appetite: m.appetite ?? "Normal",
      health_notes: m.health_notes ?? "",
      photo_url: m.photo_url,
      photo_category: m.photo_category ?? "Side",
    });
    setErrors({});
    setMeasEditing(m.id);
  }

  async function saveMeas() {
    const errs: Record<string, string> = {};
    if (!measForm.heart_girth) errs.heart_girth = t.fattening.heartGirthRequired;
    if (!measForm.body_length) errs.body_length = t.fattening.bodyLengthRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    const payload = {
      livestock_id: measAnimal!.id,
      date: measForm.date,
      heart_girth: Number(measForm.heart_girth),
      body_length: Number(measForm.body_length),
      unit: measForm.unit,
      feed_notes: measForm.feed_notes || null,
      appetite: measForm.appetite || null,
      health_notes: measForm.health_notes || null,
      photo_url: measForm.photo_url,
      photo_category: measForm.photo_category || null,
    };
    if (measEditing === "new") {
      const { data, error, queued } = await offlineInsert<OxMeasurement>(supabase, "ox_measurements", { ...payload, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setMeasurements((p) => [data, ...p]);
      if (!queued) router.refresh();
    } else {
      const { data, error } = await supabase.from("ox_measurements").update(payload).eq("id", measEditing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setMeasurements((p) => p.map((m) => m.id === measEditing ? data : m));
      router.refresh();
    }
    setSaving(false);
    closeMeas();
  }

  async function deleteMeas(id: string) {
    await supabase.from("ox_measurements").delete().eq("id", id);
    setMeasurements((p) => p.filter((m) => m.id !== id));
    closeMeas();
  }

  // Live weight preview while filling in measurement form
  const previewWeight = measForm.heart_girth && measForm.body_length
    ? estimateWeight(Number(measForm.heart_girth), Number(measForm.body_length), measForm.unit)
    : null;

  // Weight bounce on change
  const [weightBounceKey, setWeightBounceKey] = useState(0);
  const prevWeightRef = useRef<number | null>(null);

  useEffect(() => {
    if (previewWeight && previewWeight.kg !== prevWeightRef.current) {
      setWeightBounceKey((k) => k + 1);
      prevWeightRef.current = previewWeight.kg;
    }
  }, [previewWeight?.kg]);

  // Measurements for the currently-open animal panel
  const animalMeas = measAnimal
    ? measurements.filter((m) => m.livestock_id === measAnimal.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-[#10210F]">{t.livestock.title}</h1>
        <Btn onClick={openNew}><Plus size={18} /> {t.forms.newAnimal}</Btn>
      </div>

      {livestock.length === 0 && (
        <Empty
          icon={Beef}
          message={t.livestock.emptyMessage}
          primaryAction={{ label: t.forms.newAnimal, onClick: openNew }}
        />
      )}

      <div className="space-y-3">
        {livestock.map((a, i) => {
          const gain = (a.current_weight ?? 0) - (a.purchase_weight ?? 0);
          const days = a.purchased ? (daysBetween(a.purchased, today()) || 1) : 1;
          const adg = (gain / days).toFixed(2);
          const progress = a.target_weight ? Math.min(100, ((a.current_weight ?? 0) / a.target_weight) * 100) : 0;
          const measCount = measurements.filter((m) => m.livestock_id === a.id).length;
          return (
            <Card key={a.id} className="ky-slide-up" style={{ animationDelay: `${i * 0.07}s` }}>
              <div className="flex items-start gap-3 mb-3">
                {a.photo_url && (
                  <img src={a.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 flex items-start justify-between gap-3">
                  <div onClick={() => openEdit(a)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openEdit(a); }} role="button" tabIndex={0} aria-label={`Edit ${a.tag}`} className="flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5F8D34] rounded-lg">
                    <h3 className="font-serif text-xl text-[#10210F]">
                      {a.tag} <span className="font-sans text-sm text-[#2F3A28]/60 font-normal">· {a.breed}</span>
                    </h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#2F3A28]/70 mt-1">
                      <span className="inline-flex items-center gap-1"><Weight size={13} /> {a.current_weight ?? "—"} kg → {a.target_weight ?? "—"} kg</span>
                      <span className="inline-flex items-center gap-1"><TrendingUp size={13} /> {adg} {t.livestock.kgDayAvg}</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Btn variant="soft" aria-label={`Tape measure ${a.tag}`} onClick={() => { setMeasAnimal(a); }} className="!px-3 !py-2 relative">
                      <Ruler size={16} />
                      {measCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#5F8D34] text-[#F7F5ED] rounded-full text-[9px] font-bold flex items-center justify-center">
                          {measCount > 9 ? "9+" : measCount}
                        </span>
                      )}
                    </Btn>
                    <Btn variant="soft" aria-label={`Weight history for ${a.tag}`} onClick={() => setWeightHistAnimal(a)} className="!px-3 !py-2">
                      <Weight size={16} />
                    </Btn>
                  </div>
                </div>
              </div>
              <div className="h-2 bg-[#E8E3D5] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#5F8D34] to-[#6E9A3A] rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex justify-between text-xs text-[#2F3A28]/60 mt-1.5">
                <span>{progress.toFixed(0)}{t.livestock.toTarget}</span>
                <span>{t.livestock.kgIn(gain.toFixed(1), days)}</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Animal edit/create modal */}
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
        {errors._ && <p className="text-sm text-[#A94E2D] -mt-2 mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveAnimal} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => removeAnimal(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      {/* Weight log history modal */}
      <Modal
        open={!!weightHistAnimal && !weightAnimal}
        onClose={() => setWeightHistAnimal(null)}
        title={weightHistAnimal ? t.livestock.logWeightTitle(weightHistAnimal.tag) : ""}
      >
        <Btn
          onClick={() => { setWeightAnimal(weightHistAnimal); setWeightForm({ date: today(), weight: "" }); }}
          className="w-full justify-center mb-4"
        >
          <Plus size={18} /> {t.livestock.logNewWeight}
        </Btn>
        {(() => {
          const logs = weightLogs
            .filter((l) => l.livestock_id === weightHistAnimal?.id)
            .sort((a, b) => b.date.localeCompare(a.date));
          if (logs.length === 0) return (
            <p className="text-center text-sm text-[#2F3A28]/50 py-6">{t.livestock.noWeightLogs}</p>
          );
          return (
            <div className="rounded-2xl bg-[#FFFDF8] border border-[#2F3A28]/10 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#2F3A28]/10 text-xs uppercase tracking-wider text-[#2F3A28]/50">
                    <th className="text-left px-3 py-2.5">{t.forms.date}</th>
                    <th className="text-right px-3 py-2.5">{t.livestock.weightKg}</th>
                    <th className="text-right px-3 py-2.5">{t.livestock.changeKg}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2F3A28]/8">
                  {logs.map((l, idx) => {
                    const prev = logs[idx + 1];
                    const change = prev ? l.weight - prev.weight : null;
                    return (
                      <tr key={l.id}>
                        <td className="px-3 py-2.5 text-[#10210F] whitespace-nowrap">{fmtDate(l.date)}</td>
                        <td className="px-3 py-2.5 text-right font-medium text-[#10210F] whitespace-nowrap">{l.weight} kg</td>
                        <td className={`px-3 py-2.5 text-right whitespace-nowrap ${change === null ? "text-[#2F3A28]/40" : change >= 0 ? "text-[#5F8D34]" : "text-[#A94E2D]"}`}>
                          {change === null ? "—" : `${change >= 0 ? "+" : ""}${change.toFixed(1)} kg`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
      </Modal>

      {/* Weight log form modal */}
      <Modal open={!!weightAnimal} onClose={() => setWeightAnimal(null)} title={weightAnimal ? t.livestock.logWeightTitle(weightAnimal.tag) : ""}>
        <Field label={t.forms.date}><Input type="date" value={weightForm.date} onChange={(e) => setWeightForm((p) => ({ ...p, date: e.target.value }))} /></Field>
        <Field label={t.livestock.weightKg}><Input type="number" min="1" step="0.1" value={weightForm.weight} onChange={(e) => setWeightForm((p) => ({ ...p, weight: e.target.value }))} placeholder="385" /></Field>
        <Btn onClick={saveWeight} disabled={saving} className="w-full justify-center mt-2"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
      </Modal>

      {/* Tape measurement history modal */}
      <Modal
        open={!!measAnimal && !measEditing}
        onClose={() => setMeasAnimal(null)}
        title={measAnimal ? t.fattening.measurementsFor(measAnimal.tag) : ""}
      >
        <Btn onClick={openNewMeas} className="w-full justify-center mb-4">
          <Plus size={18} /> {t.fattening.addMeasurement}
        </Btn>

        {animalMeas.length === 0 ? (
          <p className="text-center text-sm text-[#2F3A28]/50 py-6">{t.fattening.emptyMeasurements}</p>
        ) : (
          <div className="rounded-2xl bg-[#FFFDF8] border border-[#2F3A28]/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#2F3A28]/10 text-xs uppercase tracking-wider text-[#2F3A28]/50">
                    <th className="text-left px-3 py-2.5">{t.forms.date}</th>
                    <th className="text-right px-3 py-2.5">{t.fattening.hgShort}</th>
                    <th className="text-right px-3 py-2.5">{t.fattening.blShort}</th>
                    <th className="text-right px-3 py-2.5">{t.fattening.estWeightShort}</th>
                    <th className="text-left px-3 py-2.5">{t.fattening.appetiteLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2F3A28]/8">
                  {animalMeas.map((m) => {
                    const w = estimateWeight(m.heart_girth, m.body_length, m.unit as "cm" | "in");
                    return (
                      <tr key={m.id} onClick={() => openEditMeas(m)} className="cursor-pointer hover:bg-[#2F3A28]/5 transition-colors">
                        <td className="px-3 py-2.5 text-[#10210F] whitespace-nowrap">{fmtDate(m.date)}</td>
                        <td className="px-3 py-2.5 text-right text-[#2F3A28]/70 whitespace-nowrap">{m.heart_girth} {m.unit}</td>
                        <td className="px-3 py-2.5 text-right text-[#2F3A28]/70 whitespace-nowrap">{m.body_length} {m.unit}</td>
                        <td className="px-3 py-2.5 text-right font-medium text-[#10210F] whitespace-nowrap">{w.kg} kg</td>
                        <td className="px-3 py-2.5 text-[#2F3A28]/70 whitespace-nowrap">{m.appetite ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Photo timeline */}
        {animalMeas.some((m) => m.photo_url) && (
          <div className="mt-4 space-y-2">
            <h3 className="font-serif text-base text-[#10210F]">{t.fattening.photoTimeline}</h3>
            {animalMeas.filter((m) => m.photo_url).map((m) => (
              <div key={m.id} className="flex items-center gap-3 bg-[#FFFDF8] rounded-2xl p-3 border border-[#2F3A28]/10">
                <img src={m.photo_url!} alt="" className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#10210F]">{m.photo_category ?? t.fattening.photoExtra}</p>
                  <p className="text-xs text-[#2F3A28]/60">{fmtDate(m.date)}</p>
                  {m.health_notes && <p className="text-xs text-[#2F3A28]/50 mt-0.5 italic">{m.health_notes}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Tape measurement form modal */}
      <Modal
        open={!!measEditing}
        onClose={closeMeas}
        title={measEditing === "new" ? t.fattening.addMeasurement : t.fattening.editMeasurement}
      >
        <Field label={t.forms.date}>
          <Input type="date" value={measForm.date} onChange={(e) => mf("date", e.target.value)} />
        </Field>

        {/* Unit toggle */}
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 font-medium mb-1.5">{t.fattening.unitLabel}</p>
          <div className="flex gap-2 bg-[#E8E3D5] p-1 rounded-full">
            {(["cm", "in"] as const).map((u) => (
              <button
                key={u}
                onClick={() => mf("unit", u)}
                className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${measForm.unit === u ? "bg-[#FFFDF8] text-[#10210F]" : "text-[#2F3A28]/70"}`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={`${t.fattening.heartGirthLabel} (${measForm.unit})`} required error={errors.heart_girth}>
            <Input
              type="number" min="0" step="0.1"
              value={measForm.heart_girth}
              onChange={(e) => mf("heart_girth", e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label={`${t.fattening.bodyLengthLabel} (${measForm.unit})`} required error={errors.body_length}>
            <Input
              type="number" min="0" step="0.1"
              value={measForm.body_length}
              onChange={(e) => mf("body_length", e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>

        {/* Live weight preview */}
        {previewWeight && (
          <div className="mb-4 px-4 py-3 rounded-2xl bg-[#E8E3D5] text-center">
            <p className="text-xs uppercase tracking-wider text-[#2F3A28]/60 mb-0.5">{t.fattening.estWeight}</p>
            <p key={weightBounceKey} className="ky-bounce font-serif text-2xl text-[#10210F]">{previewWeight.kg} kg</p>
            <p className="text-xs text-[#2F3A28]/50">{previewWeight.lb} lb</p>
          </div>
        )}

        <Field label={t.fattening.appetiteLabel}>
          <Select value={measForm.appetite} onChange={(e) => mf("appetite", e.target.value)}>
            <option value="Poor">{t.fattening.appetitePoor}</option>
            <option value="Normal">{t.fattening.appetiteNormal}</option>
            <option value="Good">{t.fattening.appetiteGood}</option>
          </Select>
        </Field>
        <Field label={t.fattening.feedNotesLabel}>
          <Input value={measForm.feed_notes} onChange={(e) => mf("feed_notes", e.target.value)} placeholder={t.forms.anyNotes} maxLength={300} />
        </Field>
        <Field label={t.fattening.healthNotesLabel}>
          <Input value={measForm.health_notes} onChange={(e) => mf("health_notes", e.target.value)} placeholder={t.forms.anyNotes} maxLength={300} />
        </Field>
        <Field label={t.fattening.photoCategoryLabel}>
          <Select value={measForm.photo_category} onChange={(e) => mf("photo_category", e.target.value)}>
            <option value="Side">{t.fattening.photoSide}</option>
            <option value="Front">{t.fattening.photoFront}</option>
            <option value="Back">{t.fattening.photoBack}</option>
            <option value="Extra">{t.fattening.photoExtra}</option>
          </Select>
        </Field>
        <Field label={t.forms.photo}>
          <PhotoUpload
            farmId={farmId}
            entity="ox_measurements"
            value={measForm.photo_url}
            onChange={(url) => mf("photo_url", url)}
          />
        </Field>
        {errors._ && <p className="text-sm text-[#A94E2D] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveMeas} disabled={saving} className="flex-1 justify-center">
            <Check size={18} /> {saving ? t.forms.saving : t.forms.save}
          </Btn>
          {measEditing !== "new" && (
            <Btn variant="danger" onClick={() => deleteMeas(measEditing!)}><Trash2 size={18} /></Btn>
          )}
        </div>
      </Modal>
    </div>
  );
}
