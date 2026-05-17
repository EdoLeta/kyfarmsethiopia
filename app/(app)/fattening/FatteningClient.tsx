"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { today, fmtDate } from "@/lib/dates";
import { Plus, Check, Trash2, ChevronLeft, Ruler, Camera } from "lucide-react";
import { offlineInsert } from "@/lib/offlineQueue";
import { useLanguage } from "@/lib/LanguageContext";

type OxProfile = {
  id: string;
  name: string;
  status: string;
  notes: string | null;
};

type OxMeasurement = {
  id: string;
  ox_id: string;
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

const emptyOx = () => ({ name: "", status: "Active", notes: "" });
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

const STATUS_COLORS: Record<string, string> = {
  "Active": "bg-[#e8dfc8] text-[#3d4a2a]",
  "Ready for Sale": "bg-[#d4e8c2] text-[#2d5a1b]",
  "Sold": "bg-[#e8d4c8] text-[#5a2b1b]",
};

export function FatteningClient({
  farmId,
  oxen: initial,
  measurements: initialMeas,
}: {
  farmId: string;
  oxen: OxProfile[];
  measurements: OxMeasurement[];
}) {
  const [oxen, setOxen] = useState(initial);
  const [measurements, setMeasurements] = useState(initialMeas);
  const [selectedOxId, setSelectedOxId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);        // ox id | "new" | null
  const [measEditing, setMeasEditing] = useState<string | null>(null); // meas id | "new" | null
  const [oxForm, setOxForm] = useState(emptyOx());
  const [measForm, setMeasForm] = useState(emptyMeas());
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();

  const of = (k: string, v: string) => setOxForm((p) => ({ ...p, [k]: v }));
  const mf = (k: string, v: string | null) => setMeasForm((p) => ({ ...p, [k]: v }));
  const closeOx = () => { setEditing(null); setErrors({}); };
  const closeMeas = () => { setMeasEditing(null); setErrors({}); };

  const selectedOx = oxen.find((o) => o.id === selectedOxId) ?? null;
  const oxMeasurements = measurements.filter((m) => m.ox_id === selectedOxId);

  // Latest estimated weight for list cards
  function latestWeight(oxId: string) {
    const latest = measurements.filter((m) => m.ox_id === oxId)[0];
    if (!latest) return null;
    return estimateWeight(latest.heart_girth, latest.body_length, latest.unit as "cm" | "in");
  }

  // --- Ox CRUD ---
  function openNewOx() { setOxForm(emptyOx()); setErrors({}); setEditing("new"); }
  function openEditOx(o: OxProfile) {
    setOxForm({ name: o.name, status: o.status, notes: o.notes ?? "" });
    setErrors({});
    setEditing(o.id);
  }

  async function saveOx() {
    const errs: Record<string, string> = {};
    if (!oxForm.name.trim()) errs.name = t.forms.errors.tagRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    const payload = { name: oxForm.name.trim(), status: oxForm.status, notes: oxForm.notes || null };
    if (editing === "new") {
      const { data, error, queued } = await offlineInsert<OxProfile>(supabase, "ox_profiles", { ...payload, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setOxen((p) => [...p, data]);
      if (!queued) router.refresh();
    } else {
      const { data, error } = await supabase.from("ox_profiles").update(payload).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setOxen((p) => p.map((o) => o.id === editing ? data : o));
      router.refresh();
    }
    setSaving(false);
    closeOx();
  }

  async function deleteOx(id: string) {
    await supabase.from("ox_profiles").delete().eq("id", id);
    setOxen((p) => p.filter((o) => o.id !== id));
    setSelectedOxId(null);
    closeOx();
  }

  // --- Measurement CRUD ---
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
      ox_id: selectedOxId!,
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
      if (data) setMeasurements((p) => [data, ...p.filter((m) => m.ox_id !== selectedOxId), ...p.filter((m) => m.ox_id === selectedOxId)].sort((a, b) => b.date.localeCompare(a.date)));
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

  // Live weight preview in measurement modal
  const previewWeight = measForm.heart_girth && measForm.body_length
    ? estimateWeight(Number(measForm.heart_girth), Number(measForm.body_length), measForm.unit)
    : null;

  // --- Render: Ox detail view ---
  if (selectedOx) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedOxId(null)} className="p-1.5 rounded-full hover:bg-[#3d4a2a]/10 transition-colors text-[#3d4a2a]/60">
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1">
            <h1 className="font-serif text-2xl text-[#2d3820]">{selectedOx.name}</h1>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[selectedOx.status] ?? "bg-[#e8dfc8] text-[#3d4a2a]"}`}>
              {t.fattening.statusLabel(selectedOx.status)}
            </span>
          </div>
          <Btn variant="soft" onClick={() => openEditOx(selectedOx)} className="!px-3 !py-2 !text-xs">{t.fattening.edit}</Btn>
        </div>

        {selectedOx.notes && (
          <p className="text-sm text-[#3d4a2a]/60 italic px-1">&ldquo;{selectedOx.notes}&rdquo;</p>
        )}

        <Btn onClick={openNewMeas} className="w-full justify-center">
          <Plus size={18} /> {t.fattening.addMeasurement}
        </Btn>

        {/* Measurement history table */}
        {oxMeasurements.length === 0 ? (
          <Empty
            icon={Ruler}
            message={t.fattening.emptyMeasurements}
            primaryAction={{ label: t.fattening.addMeasurement, onClick: openNewMeas }}
          />
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-lg text-[#2d3820] mb-2">{t.fattening.history}</h2>
              <div className="rounded-2xl bg-[#faf6ea] border border-[#3d4a2a]/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#3d4a2a]/10 text-xs uppercase tracking-wider text-[#3d4a2a]/50">
                        <th className="text-left px-3 py-2.5">{t.forms.date}</th>
                        <th className="text-right px-3 py-2.5">{t.fattening.hgShort}</th>
                        <th className="text-right px-3 py-2.5">{t.fattening.blShort}</th>
                        <th className="text-right px-3 py-2.5">{t.fattening.estWeightShort}</th>
                        <th className="text-left px-3 py-2.5">{t.fattening.appetiteLabel}</th>
                        <th className="text-left px-3 py-2.5">{t.fattening.healthNotesLabel}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3d4a2a]/8">
                      {oxMeasurements.map((m) => {
                        const w = estimateWeight(m.heart_girth, m.body_length, m.unit as "cm" | "in");
                        return (
                          <tr key={m.id} onClick={() => openEditMeas(m)} className="cursor-pointer hover:bg-[#3d4a2a]/5 transition-colors">
                            <td className="px-3 py-2.5 text-[#2d3820] whitespace-nowrap">{fmtDate(m.date)}</td>
                            <td className="px-3 py-2.5 text-right text-[#3d4a2a]/70 whitespace-nowrap">{m.heart_girth} {m.unit}</td>
                            <td className="px-3 py-2.5 text-right text-[#3d4a2a]/70 whitespace-nowrap">{m.body_length} {m.unit}</td>
                            <td className="px-3 py-2.5 text-right font-medium text-[#2d3820] whitespace-nowrap">{w.kg} kg</td>
                            <td className="px-3 py-2.5 text-[#3d4a2a]/70 whitespace-nowrap">{m.appetite ?? "—"}</td>
                            <td className="px-3 py-2.5 text-[#3d4a2a]/60 max-w-[120px] truncate">{m.health_notes ?? "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Photo timeline */}
            {oxMeasurements.some((m) => m.photo_url) && (
              <div>
                <h2 className="font-serif text-lg text-[#2d3820] mb-2">{t.fattening.photoTimeline}</h2>
                <div className="space-y-3">
                  {oxMeasurements.filter((m) => m.photo_url).map((m) => (
                    <Card key={m.id} className="!p-3 flex items-center gap-3">
                      <img
                        src={m.photo_url!}
                        alt=""
                        className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#2d3820]">{m.photo_category ?? t.fattening.photoExtra}</p>
                        <p className="text-xs text-[#3d4a2a]/60">{fmtDate(m.date)}</p>
                        {m.health_notes && <p className="text-xs text-[#3d4a2a]/50 mt-0.5 italic">{m.health_notes}</p>}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Measurement modal */}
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
            <p className="text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 font-medium mb-1.5">{t.fattening.unitLabel}</p>
            <div className="flex gap-2 bg-[#e8dfc8] p-1 rounded-full">
              {(["cm", "in"] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => mf("unit", u)}
                  className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${measForm.unit === u ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"}`}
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
            <div className="mb-4 px-4 py-3 rounded-2xl bg-[#e8dfc8] text-center">
              <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60 mb-0.5">{t.fattening.estWeight}</p>
              <p className="font-serif text-2xl text-[#2d3820]">{previewWeight.kg} kg</p>
              <p className="text-xs text-[#3d4a2a]/50">{previewWeight.lb} lb</p>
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
          {errors._ && <p className="text-sm text-[#a04030] mb-2">{errors._}</p>}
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

  // --- Render: Ox list view ---
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-[#2d3820]">{t.fattening.title}</h1>
        <Btn onClick={openNewOx}><Plus size={18} /> {t.fattening.addOx}</Btn>
      </div>

      {oxen.length === 0 && (
        <Empty
          icon={Ruler}
          message={t.fattening.emptyMessage}
          primaryAction={{ label: t.fattening.addOx, onClick: openNewOx }}
        />
      )}

      <div className="space-y-3">
        {oxen.map((o) => {
          const w = latestWeight(o.id);
          return (
            <Card key={o.id} onClick={() => setSelectedOxId(o.id)}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-xl text-[#2d3820]">{o.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[o.status] ?? "bg-[#e8dfc8] text-[#3d4a2a]"}`}>
                      {t.fattening.statusLabel(o.status)}
                    </span>
                    {w && (
                      <span className="text-xs text-[#3d4a2a]/60">
                        {w.kg} kg
                      </span>
                    )}
                  </div>
                  {o.notes && <p className="text-xs text-[#3d4a2a]/50 mt-1 italic truncate max-w-[200px]">{o.notes}</p>}
                </div>
                <div className="flex items-center gap-1 text-[#3d4a2a]/30">
                  <Camera size={14} />
                  <span className="text-xs">{measurements.filter((m) => m.ox_id === o.id && m.photo_url).length}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Ox modal */}
      <Modal
        open={!!editing}
        onClose={closeOx}
        title={editing === "new" ? t.fattening.addOx : t.fattening.editOx}
      >
        <Field label={t.fattening.oxName} required error={errors.name}>
          <Input
            value={oxForm.name}
            onChange={(e) => of("name", e.target.value)}
            placeholder={t.fattening.oxNamePlaceholder}
            maxLength={80}
          />
        </Field>
        <Field label={t.fattening.statusLabel("")}>
          <Select value={oxForm.status} onChange={(e) => of("status", e.target.value)}>
            <option value="Active">{t.fattening.statusActive}</option>
            <option value="Ready for Sale">{t.fattening.statusReady}</option>
            <option value="Sold">{t.fattening.statusSold}</option>
          </Select>
        </Field>
        <Field label={t.forms.notes}>
          <Textarea value={oxForm.notes} onChange={(e) => of("notes", e.target.value)} maxLength={500} />
        </Field>
        {errors._ && <p className="text-sm text-[#a04030] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveOx} disabled={saving} className="flex-1 justify-center">
            <Check size={18} /> {saving ? t.forms.saving : t.forms.save}
          </Btn>
          {editing !== "new" && (
            <Btn variant="danger" onClick={() => deleteOx(editing!)}><Trash2 size={18} /></Btn>
          )}
        </div>
      </Modal>
    </div>
  );
}
