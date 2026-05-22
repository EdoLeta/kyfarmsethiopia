"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { PhotoUpload } from "@/components/PhotoUpload";
import { PlantCombobox } from "@/components/PlantCombobox";
import { Plant, addDays } from "@/lib/plantsData";
import { today, daysBetween, fmtDate } from "@/lib/dates";
import { Plus, Package, MapPin, Calendar, Leaf, Check, Trash2, ArrowUpDown, Pencil, Clock } from "lucide-react";
import { offlineInsert } from "@/lib/offlineQueue";
import { useLanguage } from "@/lib/LanguageContext";

type Seedling = {
  id: string;
  variety: string;
  qty: number;
  sown: string | null;
  ready: string | null;
  location: string | null;
  notes: string | null;
  photo_url: string | null;
  status: string;
};

type Form = Omit<Seedling, "id">;

const STATUS_FILTERS = ["All", "Seedling", "Rooting", "Ready to sell", "Sold"] as const;
type StatusFilter = typeof STATUS_FILTERS[number];

const SORT_OPTIONS = [
  { value: "ready",  labelKey: "sortReady" as const },
  { value: "name",   labelKey: "sortName"  as const },
  { value: "qty",    labelKey: "sortQty"   as const },
] as const;
type SortOption = typeof SORT_OPTIONS[number]["value"];

const STATUS_COLORS: Record<string, string> = {
  "Seedling":      "bg-[#E8E3D5] text-[#2F3A28]",
  "Rooting":       "bg-[#EEF3DF] text-[#2F3A28]",
  "Ready to sell": "bg-[#5F8D34] text-[#F7F5ED]",
  "Sold":          "bg-[#2F3A28]/20 text-[#2F3A28]/60",
};

const emptyForm = (): Form => ({
  variety: "", qty: 0, sown: today(), ready: "", location: "", notes: "", photo_url: null, status: "Seedling",
});

export function SeedlingsClient({ farmId, seedlings: initial, autoOpen }: { farmId: string; seedlings: Seedling[]; autoOpen?: string }) {
  const [seedlings, setSeedlings] = useState(initial);
  const [filter, setFilter] = useState<StatusFilter>("All");
  const [sort, setSort] = useState<SortOption>("ready");
  const [preview, setPreview] = useState<Seedling | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();

  // Sliding filter chip indicator
  const chipRowRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [sliderStyle, setSliderStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const activeIndex = STATUS_FILTERS.indexOf(filter);
    const chip = chipRefs.current[activeIndex];
    const row = chipRowRef.current;
    if (!chip || !row) return;
    const rowRect = row.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    setSliderStyle({ left: chipRect.left - rowRect.left + row.scrollLeft, width: chipRect.width });
  }, [filter]);

  const statusLabel = (s: string) => {
    if (s === "All") return t.seedlings.filterAll;
    if (s === "Seedling") return t.seedlings.statusSeedling;
    if (s === "Rooting") return t.seedlings.statusRooting;
    if (s === "Ready to sell") return t.seedlings.statusReadyToSell;
    if (s === "Sold") return t.seedlings.statusSold;
    return s;
  };

  const openNew = () => { setForm(emptyForm()); setErrors({}); setSelectedPlant(null); setEditing("new"); };
  const openEdit = (s: Seedling) => {
    setForm({ variety: s.variety, qty: s.qty, sown: s.sown, ready: s.ready, location: s.location, notes: s.notes, photo_url: s.photo_url, status: s.status ?? "Seedling" });
    setErrors({});
    setSelectedPlant(null);
    setPreview(null);
    setEditing(s.id);
  };

  useEffect(() => { if (autoOpen === "new") openNew(); }, []);
  const close = () => { setEditing(null); setErrors({}); };
  const f = (k: keyof Form, v: string | number | null) => setForm((p) => ({ ...p, [k]: v }));

  async function save() {
    const errs: Record<string, string> = {};
    if (!form.variety) errs.variety = t.forms.errors.plantVarietyRequired;
    if (!form.qty) errs.qty = t.forms.errors.quantityRequired;
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    if (editing === "new") {
      const { data, error, queued } = await offlineInsert<Seedling>(supabase, "seedlings", { ...form, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setSeedlings((p) => [...p, data]);
      if (!queued) router.refresh();
    } else {
      const { data, error } = await supabase.from("seedlings").update(form).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setSeedlings((p) => p.map((s) => s.id === editing ? data : s));
      router.refresh();
    }
    setSaving(false);
    close();
  }

  async function remove(id: string) {
    await supabase.from("seedlings").delete().eq("id", id);
    setSeedlings((p) => p.filter((s) => s.id !== id));
    close();
  }

  const visible = seedlings
    .filter((s) => filter === "All" || s.status === filter)
    .sort((a, b) => {
      if (sort === "ready") {
        if (!a.ready && !b.ready) return 0;
        if (!a.ready) return 1;
        if (!b.ready) return -1;
        return a.ready.localeCompare(b.ready);
      }
      if (sort === "name") return a.variety.localeCompare(b.variety);
      if (sort === "qty") return b.qty - a.qty;
      return 0;
    });

  const counts = STATUS_FILTERS.reduce<Record<string, number>>((acc, s) => {
    acc[s] = s === "All" ? seedlings.length : seedlings.filter((x) => x.status === s).length;
    return acc;
  }, {});

  const sortLabels: Record<SortOption, string> = {
    ready: t.forms.readyDate,
    name: t.seedlings.sortName,
    qty: t.forms.quantity,
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl text-[#10210F]">{t.seedlings.title}</h1>
        </div>
        <Btn onClick={openNew}><Plus size={18} /> {t.forms.addBatch}</Btn>
      </div>

      {seedlings.length === 0 && (
        <Empty
          icon={Leaf}
          message={t.seedlings.emptyMessage}
          primaryAction={{ label: t.forms.addBatch, onClick: openNew }}
        />
      )}

      {seedlings.length > 0 && (
        <>
          {/* Filter chips */}
          <div ref={chipRowRef} className="relative flex gap-2 overflow-x-auto pb-1 -mx-5 px-5 scrollbar-hide">
            {/* Sliding pill background */}
            <div
              className="absolute top-0 h-full bg-[#2F3A28] rounded-full pointer-events-none transition-all duration-250"
              style={{ left: sliderStyle.left + 20, width: sliderStyle.width, transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)' }}
            />
            {STATUS_FILTERS.map((s, idx) => (
              <button
                key={s}
                ref={(el) => { chipRefs.current[idx] = el; }}
                onClick={() => setFilter(s)}
                className={`relative flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap z-10 ${
                  filter === s ? "text-[#F7F5ED]" : "bg-[#E8E3D5] text-[#2F3A28]/70 hover:bg-[#E8E3D5]"
                }`}
              >
                {statusLabel(s)} {counts[s] > 0 && <span className="opacity-60 ml-0.5">{counts[s]}</span>}
              </button>
            ))}
          </div>

          {/* Sort row */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#2F3A28]/50">
              {visible.length} {visible.length !== 1 ? t.seedlings.batches : t.seedlings.batch}
              {filter !== "All" ? ` · ${statusLabel(filter)}` : ""}
            </p>
            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={12} className="text-[#2F3A28]/40" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="text-xs text-[#2F3A28]/70 bg-transparent border-none focus:outline-none cursor-pointer font-medium"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{sortLabels[o.value]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Card list */}
          <div className="space-y-3">
            {visible.length === 0 && (
              <p className="text-center text-sm text-[#2F3A28]/50 py-8">{t.seedlings.emptyFilter(statusLabel(filter))}</p>
            )}
            {visible.map((s, i) => {
              const days = s.ready ? daysBetween(today(), s.ready) : null;
              const isOverdue = days !== null && days < 0;
              const readyLabel = days === null
                ? t.seedlings.noDate
                : days < 0 ? t.seedlings.overdue
                : days === 0 ? t.seedlings.readyToday
                : t.seedlings.daysToReady(days);
              const isReady = days !== null && days <= 7;
              return (
                <Card key={s.id} onClick={() => setPreview(s)} className={`ky-slide-up${isOverdue ? " ky-shake" : ""}`} style={{ animationDelay: `${i * 0.06}s` }}>
                  <div className="flex items-start gap-3">
                    {s.photo_url && (
                      <img src={s.photo_url} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-xl text-[#10210F]">{s.variety}</h3>
                        <span className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 ${STATUS_COLORS[s.status] ?? "bg-[#E8E3D5] text-[#2F3A28]"}`}>
                          {statusLabel(s.status)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#2F3A28]/70 mt-1">
                        <span className="inline-flex items-center gap-1"><Package size={13} /> {s.qty} {t.seedlings.plants}</span>
                        {s.sown && <span className="inline-flex items-center gap-1"><Calendar size={13} /> {fmtDate(s.sown)}</span>}
                        {s.ready && (
                          <span className={`inline-flex items-center gap-1 ${isReady ? "text-[#5F8D34] font-medium" : ""}`}>
                            → {readyLabel}
                          </span>
                        )}
                      </div>
                      {s.notes && <p className="text-xs text-[#2F3A28]/60 mt-1.5 italic">&ldquo;{s.notes}&rdquo;</p>}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>


        </>
      )}

      {/* Preview sheet */}
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.variety ?? ""}>
        {preview && (() => {
          const days = preview.ready ? daysBetween(today(), preview.ready) : null;
          const readyLabel = days === null
            ? t.seedlings.noReadyDate
            : days < 0 ? t.seedlings.daysOverdue(Math.abs(days))
            : days === 0 ? t.seedlings.readyToday
            : t.seedlings.readyInDays(days);
          const isReady = days !== null && days <= 7;
          return (
            <div className="space-y-4">
              {preview.photo_url && (
                <img src={preview.photo_url} alt="" className="w-full h-48 object-cover rounded-2xl" />
              )}

              <div className="flex items-center gap-2">
                <span className={`text-sm px-3 py-1.5 rounded-full font-medium ${STATUS_COLORS[preview.status] ?? "bg-[#E8E3D5] text-[#2F3A28]"}`}>
                  {statusLabel(preview.status)}
                </span>
                {preview.ready && (
                  <span className={`text-sm px-3 py-1.5 rounded-full font-medium ${isReady ? "bg-[#5F8D34] text-[#F7F5ED]" : "bg-[#E8E3D5] text-[#2F3A28]"}`}>
                    {readyLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#F7F5ED] rounded-xl p-3">
                  <p className="text-xs text-[#2F3A28]/50 uppercase tracking-wider mb-1">{t.forms.quantity}</p>
                  <p className="font-serif text-2xl text-[#10210F]">{preview.qty}</p>
                  <p className="text-xs text-[#2F3A28]/60">{t.seedlings.plants}</p>
                </div>
                <div className="bg-[#F7F5ED] rounded-xl p-3">
                  <p className="text-xs text-[#2F3A28]/50 uppercase tracking-wider mb-1">{t.seedlings.daysLeft}</p>
                  <p className="font-serif text-2xl text-[#10210F]">{days !== null ? Math.max(0, days) : "—"}</p>
                  <p className="text-xs text-[#2F3A28]/60">{t.seedlings.toReadyDate}</p>
                </div>
              </div>

              <div className="space-y-2">
                {preview.sown && (
                  <div className="flex items-center justify-between py-2.5 border-b border-[#2F3A28]/8">
                    <span className="flex items-center gap-2 text-sm text-[#2F3A28]/60"><Calendar size={14} /> {t.seedlings.sownLabel}</span>
                    <span className="text-sm font-medium text-[#10210F]">{fmtDate(preview.sown)}</span>
                  </div>
                )}
                {preview.ready && (
                  <div className="flex items-center justify-between py-2.5 border-b border-[#2F3A28]/8">
                    <span className="flex items-center gap-2 text-sm text-[#2F3A28]/60"><Clock size={14} /> {t.seedlings.readyLabel}</span>
                    <span className="text-sm font-medium text-[#10210F]">{fmtDate(preview.ready)}</span>
                  </div>
                )}
                {preview.location && (
                  <div className="flex items-center justify-between py-2.5 border-b border-[#2F3A28]/8">
                    <span className="flex items-center gap-2 text-sm text-[#2F3A28]/60"><MapPin size={14} /> {t.forms.location}</span>
                    <span className="text-sm font-medium text-[#10210F]">{preview.location}</span>
                  </div>
                )}
              </div>

              {preview.notes && (
                <div className="bg-[#F7F5ED] rounded-xl p-3">
                  <p className="text-xs text-[#2F3A28]/50 uppercase tracking-wider mb-1.5">{t.forms.notes}</p>
                  <p className="text-sm text-[#10210F] leading-relaxed">{preview.notes}</p>
                </div>
              )}

              <Btn onClick={() => openEdit(preview)} className="w-full justify-center mt-2">
                <Pencil size={16} /> {t.seedlings.editBatch}
              </Btn>
            </div>
          );
        })()}
      </Modal>

      <Modal open={!!editing} onClose={close} title={editing === "new" ? t.forms.newSeedlingBatch : t.forms.editSeedlingBatch}>
        <Field label={t.forms.photo}>
          <PhotoUpload farmId={farmId} entity="seedlings" value={form.photo_url} onChange={(url) => f("photo_url", url)} />
        </Field>
        <Field label={t.seedlings.plantOrBatchName} required error={errors.variety}>
          <PlantCombobox
            value={form.variety}
            onPlantSelect={(plant, name) => {
              setSelectedPlant(plant);
              f("variety", name);
              if (plant && form.sown) f("ready", addDays(form.sown, plant.daysToMature));
            }}
          />
        </Field>
        {selectedPlant && (
          <div className="flex items-center gap-2 -mt-1 mb-1 px-1">
            <span className="text-xs text-[#5F8D34] bg-[#EEF3DF] px-2.5 py-1 rounded-full">
              {t.seedlings.maturesTooltip(selectedPlant.daysToMature)}
            </span>
          </div>
        )}
        <Field label={t.forms.quantity} required error={errors.qty}>
          <Input type="number" min="1" step="1" value={form.qty || ""} onChange={(e) => f("qty", Number(e.target.value))} placeholder="48" />
        </Field>
        <Field label={t.forms.status}>
          <Select value={form.status} onChange={(e) => f("status", e.target.value)}>
            <option value="Seedling">{t.seedlings.statusSeedling}</option>
            <option value="Rooting">{t.seedlings.statusRooting}</option>
            <option value="Ready to sell">{t.seedlings.statusReadyToSell}</option>
            <option value="Sold">{t.seedlings.statusSold}</option>
          </Select>
        </Field>
        <Field label={t.forms.sownDate}>
          <Input
            type="date"
            value={form.sown ?? ""}
            onChange={(e) => {
              f("sown", e.target.value);
              if (selectedPlant && e.target.value) f("ready", addDays(e.target.value, selectedPlant.daysToMature));
            }}
          />
        </Field>
        <Field label={t.forms.readyDate}><Input type="date" value={form.ready ?? ""} onChange={(e) => f("ready", e.target.value)} /></Field>
        <Field label={t.forms.notes}>
          <Textarea value={form.notes ?? ""} onChange={(e) => f("notes", e.target.value)} placeholder={t.seedlings.anyNotes} maxLength={500} />
        </Field>
        {errors._ && <p className="text-sm text-[#A94E2D] -mt-2 mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={save} disabled={saving} className="flex-1 justify-center">
            <Check size={18} /> {saving ? t.forms.saving : t.forms.save}
          </Btn>
          {editing !== "new" && (
            <Btn variant="danger" onClick={() => remove(editing!)}><Trash2 size={18} /></Btn>
          )}
        </div>
      </Modal>
    </div>
  );
}
