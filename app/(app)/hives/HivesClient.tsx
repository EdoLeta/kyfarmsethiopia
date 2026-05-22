"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { today, daysBetween, fmtDate } from "@/lib/dates";
import { Plus, MapPin, Check, Trash2, Hexagon } from "lucide-react";
import { offlineInsert } from "@/lib/offlineQueue";
import { useLanguage } from "@/lib/LanguageContext";

type Hive = {
  id: string;
  name: string;
  location: string | null;
  queen_age: string | null;
  last_inspection: string | null;
  health: string;
  notes: string | null;
  photo_url: string | null;
};

type Harvest = {
  id: string;
  hive_id: string | null;
  hive_name: string | null;
  date: string;
  kg: number;
  jars: number | null;
  batch_code: string | null;
  notes: string | null;
  photo_url: string | null;
};

const emptyHive = () => ({ name: "", location: "", queen_age: "", last_inspection: today(), health: "Good", notes: "", photo_url: null as string | null });
const emptyHarvest = (hives: Hive[]) => ({ hive_id: hives[0]?.id ?? "", hive_name: hives[0]?.name ?? "", date: today(), kg: "", notes: "", photo_url: null as string | null });

export function HivesClient({ farmId, hives: initial, harvests: initialHarvests, autoOpen }: { farmId: string; hives: Hive[]; harvests: Harvest[]; autoOpen?: string }) {
  const [hives, setHives] = useState(initial);
  const [harvests, setHarvests] = useState(initialHarvests);
  const [editing, setEditing] = useState<string | null>(null);
  const [harvestOpen, setHarvestOpen] = useState(false);
  const [form, setForm] = useState<ReturnType<typeof emptyHive>>(emptyHive());
  const [harvestForm, setHarvestForm] = useState<{ hive_id: string; hive_name: string; date: string; kg: string; notes: string; photo_url: string | null }>(emptyHarvest(initial));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();

  useEffect(() => { if (autoOpen === "harvest") setHarvestOpen(true); }, []);

  const f = (k: string, v: string | null) => setForm((p) => ({ ...p, [k]: v }));
  const hf = (k: string, v: string) => setHarvestForm((p) => ({ ...p, [k]: v }));
  const close = () => { setEditing(null); setErrors({}); };

  async function saveHive() {
    const errs: Record<string, string> = {};
    if (!form.name) errs.name = t.forms.errors.hiveNameRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    if (editing === "new") {
      const { data, error, queued } = await offlineInsert<Hive>(supabase, "hives", { ...form, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setHives((p) => [...p, data]);
      if (!queued) router.refresh();
      setSaving(false); close(); return;
    } else {
      const { data, error } = await supabase.from("hives").update(form).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setHives((p) => p.map((h) => h.id === editing ? data : h));
    }
    setSaving(false);
    close();
    router.refresh();
  }

  async function removeHive(id: string) {
    await supabase.from("hives").delete().eq("id", id);
    setHives((p) => p.filter((h) => h.id !== id));
    close();
  }

  async function saveHarvest() {
    if (!harvestForm.hive_id || !harvestForm.kg) return;
    setSaving(true);
    const selectedHive = hives.find((h) => h.id === harvestForm.hive_id);
    const payload = {
      farm_id: farmId,
      hive_id: harvestForm.hive_id,
      hive_name: selectedHive?.name ?? harvestForm.hive_name,
      date: harvestForm.date,
      kg: Number(harvestForm.kg),
      notes: harvestForm.notes || null,
      photo_url: harvestForm.photo_url,
    };
    const { data, error, queued } = await offlineInsert<Harvest>(supabase, "harvests", payload);
    if (error) { setErrors({ harvest: error }); setSaving(false); return; }
    if (data) setHarvests((p) => [data, ...p]);
    setErrors({});
    setHarvestForm(emptyHarvest(hives));
    setSaving(false);
    setHarvestOpen(false);
    if (!queued) router.refresh();
  }

  const totalKg = harvests.reduce((s, h) => s + Number(h.kg || 0), 0);

  const lastInspectedDate = hives.reduce<string | null>((latest, h) => {
    if (!h.last_inspection) return latest;
    return !latest || h.last_inspection > latest ? h.last_inspection : latest;
  }, null);

  const daysSinceInspection = lastInspectedDate ? daysBetween(lastInspectedDate, today()) : null;
  const lastInspectionText = daysSinceInspection !== null
    ? t.hives.lastInspectionDays(daysSinceInspection)
    : t.hives.noInspections;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-[#10210F]">{t.hives.title}</h1>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className="text-xs bg-[#E8E3D5] text-[#2F3A28] px-2.5 py-1 rounded-full">
              {hives.length} {hives.length !== 1 ? t.hives.activeHives : t.hives.activeHive}
            </span>
            <span className="text-xs bg-[#E8E3D5] text-[#2F3A28] px-2.5 py-1 rounded-full">
              {totalKg.toFixed(1)} {t.hives.kgHarvested}
            </span>
            <span className="text-xs bg-[#E8E3D5] text-[#2F3A28] px-2.5 py-1 rounded-full">
              {lastInspectionText}
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {hives.length > 0 && (
            <Btn variant="soft" onClick={() => setHarvestOpen(true)} className="!text-xs !px-3">{t.forms.logHoneyHarvest}</Btn>
          )}
          <Btn onClick={() => { setForm(emptyHive()); setEditing("new"); }}><Plus size={18} /> {t.forms.newHive}</Btn>
        </div>
      </div>

      {hives.length === 0 && (
        <Empty
          icon={Hexagon}
          message={t.hives.emptyMessage}
          primaryAction={{ label: t.forms.newHive, onClick: () => { setForm(emptyHive()); setEditing("new"); } }}
        />
      )}

      {hives.length > 0 && (
      <div>
        <h2 className="font-serif text-xl text-[#10210F] mb-3">{t.hives.hivesSection}</h2>
        <div className="space-y-3">
        {hives.map((h, i) => {
          const since = h.last_inspection ? daysBetween(h.last_inspection, today()) : null;
          const overdue = since !== null && since > 14;
          return (
            <Card key={h.id} className="ky-slide-up" style={{ animationDelay: `${i * 0.07}s` }} onClick={() => { setForm({ name: h.name, location: h.location ?? "", queen_age: h.queen_age ?? "", last_inspection: h.last_inspection ?? today(), health: h.health, notes: h.notes ?? "", photo_url: h.photo_url }); setEditing(h.id); }}>
              <div className="flex items-start gap-3">
                {h.photo_url && (
                  <img src={h.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="font-serif text-xl text-[#10210F]">{h.name}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#2F3A28]/70 mt-1">
                      {h.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {h.location}</span>}
                      {h.queen_age && <span>{t.hives.queenLabel(h.queen_age)}</span>}
                      <span>{t.hives.healthLabel(h.health)}</span>
                    </div>
                    {h.notes && <p className="text-xs text-[#2F3A28]/60 mt-2 italic">&ldquo;{h.notes}&rdquo;</p>}
                  </div>
                  <div className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${overdue ? "bg-[#A94E2D] text-[#F7F5ED]" : "bg-[#E8E3D5] text-[#2F3A28]"}`}>
                    {since !== null ? t.hives.lastDaysAgo(since) : t.hives.notInspected}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        </div>
      </div>
      )}

      {harvests.length > 0 && (
        <div className="pt-2">
          <h2 className="font-serif text-xl text-[#10210F] mb-3">{t.hives.recentHarvests}</h2>
          <div className="space-y-2">
            {harvests.map((h, i) => (
              <Card key={h.id} className={`!py-3 ky-slide-up flex items-center justify-between text-sm`} style={{ animationDelay: `${(hives.length + i) * 0.06}s` }}>
                <div>
                  <p className="text-[#10210F] font-medium">{h.kg} kg · {h.jars ?? 0} {t.hives.jars}</p>
                  <p className="text-xs text-[#2F3A28]/60">{h.hive_name} · {fmtDate(h.date)}{h.batch_code ? ` · ${t.hives.batchLabel} ${h.batch_code}` : ""}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={!!editing} onClose={close} title={editing === "new" ? t.forms.newHive : t.forms.editHive}>
        <Field label={t.forms.photo}>
          <PhotoUpload farmId={farmId} entity="hives" value={form.photo_url} onChange={(url) => f("photo_url", url)} />
        </Field>
        <Field label={t.hives.hiveName} required error={errors.name}><Input value={form.name} onChange={(e) => f("name", e.target.value)} placeholder="Hive #3 — Apple Tree" maxLength={80} /></Field>
        <Field label={t.forms.status}>
          <Select value={form.health} onChange={(e) => f("health", e.target.value)}>
            <option value="Strong">{t.hives.statusStrong}</option>
            <option value="Good">{t.hives.statusGood}</option>
            <option value="Weak">{t.hives.statusWeak}</option>
            <option value="Concerned">{t.hives.statusConcerned}</option>
          </Select>
        </Field>
        <Field label={t.hives.lastInspectionField}><Input type="date" value={form.last_inspection} onChange={(e) => f("last_inspection", e.target.value)} /></Field>
        <Field label={t.forms.notes}><Textarea value={form.notes} onChange={(e) => f("notes", e.target.value)} maxLength={500} /></Field>
        {errors._ && <p className="text-sm text-[#A94E2D] -mt-2 mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveHive} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => removeHive(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      <Modal open={harvestOpen} onClose={() => setHarvestOpen(false)} title={t.forms.logHoneyHarvest}>
        <Field label={t.forms.date}><Input type="date" value={harvestForm.date} onChange={(e) => hf("date", e.target.value)} /></Field>
        <Field label={t.hives.hiveField}>
          <Select value={harvestForm.hive_id} onChange={(e) => hf("hive_id", e.target.value)}>
            {hives.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </Select>
        </Field>
        <Field label={t.hives.amountKg}><Input type="number" min="0.1" step="0.1" value={harvestForm.kg} onChange={(e) => hf("kg", e.target.value)} /></Field>
        <Field label={t.forms.notes}><Input value={harvestForm.notes} onChange={(e) => hf("notes", e.target.value)} placeholder={t.forms.anyNotes} maxLength={300} /></Field>
        <Field label={t.forms.photo}>
          <PhotoUpload farmId={farmId} entity="harvests" value={harvestForm.photo_url} onChange={(url) => setHarvestForm((p) => ({ ...p, photo_url: url }))} />
        </Field>
        {errors.harvest && <p className="text-sm text-[#A94E2D] mb-2">{errors.harvest}</p>}
        <Btn onClick={saveHarvest} disabled={saving} className="w-full justify-center mt-4"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
      </Modal>
    </div>
  );
}
