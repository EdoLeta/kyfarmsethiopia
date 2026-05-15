import React, { useState, useEffect, useMemo } from "react";
import {
  Sprout, Hexagon, Beef, Home, Package, DollarSign, Plus, X,
  TrendingUp, Calendar, MapPin, Weight, Trash2, ChevronRight,
  Leaf, Sun, Edit3, Check
} from "lucide-react";

// ---------- Storage helpers ----------
const SK = "kyfarms_v1_";
async function loadKey(key, fallback) {
  try {
    const r = await window.storage.get(SK + key);
    return r ? JSON.parse(r.value) : fallback;
  } catch {
    return fallback;
  }
}
async function saveKey(key, value) {
  try { await window.storage.set(SK + key, JSON.stringify(value)); } catch {}
}

// ---------- Seed data so the app feels alive on first open ----------
const seedData = {
  seedlings: [
    { id: "s1", variety: "Roma Tomato", sown: "2026-04-20", qty: 48, location: "Bench A", ready: "2026-05-20", notes: "Started indoors, good germination" },
    { id: "s2", variety: "Sweet Basil", sown: "2026-04-25", qty: 72, location: "Bench B", ready: "2026-05-18", notes: "" },
    { id: "s3", variety: "Bell Pepper", sown: "2026-04-10", qty: 30, location: "Bench A", ready: "2026-05-25", notes: "Slow start, mom watering daily" },
  ],
  hives: [
    { id: "h1", name: "Hive #1 — Oak Meadow", location: "North field", queenAge: "2024", lastInspection: "2026-05-08", health: "Strong", notes: "Heavy honey flow" },
    { id: "h2", name: "Hive #2 — Creekside", location: "By the creek", queenAge: "2025", lastInspection: "2026-05-10", health: "Good", notes: "Mite count low" },
  ],
  harvests: [
    { id: "ha1", date: "2026-04-28", hive: "Hive #1 — Oak Meadow", kg: 12.5, jars: 25, batch: "B2026-01" },
  ],
  livestock: [
    { id: "l1", tag: "C-104", breed: "Angus steer", purchased: "2026-02-15", purchaseWeight: 280, purchaseCost: 850, currentWeight: 385, targetWeight: 550, notes: "" },
    { id: "l2", tag: "C-105", breed: "Angus steer", purchased: "2026-02-15", purchaseWeight: 270, purchaseCost: 830, currentWeight: 370, targetWeight: 550, notes: "Slightly slower gain" },
  ],
  weightLogs: [
    { id: "w1", animalTag: "C-104", date: "2026-03-15", weight: 320 },
    { id: "w2", animalTag: "C-104", date: "2026-04-15", weight: 355 },
    { id: "w3", animalTag: "C-104", date: "2026-05-10", weight: 385 },
  ],
  sales: [
    { id: "sa1", date: "2026-05-05", product: "Roma Tomato seedlings", qty: 12, amount: 36, customer: "Farmer's Market" },
    { id: "sa2", date: "2026-05-02", product: "Honey jars (500g)", qty: 8, amount: 96, customer: "Local cafe" },
  ],
  expenses: [
    { id: "e1", date: "2026-04-01", category: "Feed", amount: 240, notes: "Grain — 2 bags" },
    { id: "e2", date: "2026-04-15", category: "Seeds", amount: 65, notes: "Spring varieties" },
  ],
};

// ---------- Small UI primitives ----------
const Btn = ({ children, onClick, variant = "primary", className = "", type = "button" }) => {
  const base = "px-5 py-3 rounded-full font-medium transition-all active:scale-95 inline-flex items-center gap-2 text-sm tracking-wide";
  const styles = {
    primary: "bg-[#3d4a2a] text-[#f5efe0] hover:bg-[#2d3820] shadow-sm",
    ghost: "bg-transparent text-[#3d4a2a] hover:bg-[#3d4a2a]/10 border border-[#3d4a2a]/20",
    danger: "bg-[#a04030] text-[#f5efe0] hover:bg-[#802818]",
    soft: "bg-[#e8dfc8] text-[#3d4a2a] hover:bg-[#dcd0b3]",
  };
  return <button type={type} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>{children}</button>;
};

const Field = ({ label, children }) => (
  <label className="block mb-4">
    <span className="block text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 mb-1.5 font-medium">{label}</span>
    {children}
  </label>
);

const Input = (p) => (
  <input {...p} className={`w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:border-[#3d4a2a] focus:outline-none text-[#2d3820] placeholder-[#3d4a2a]/40 ${p.className || ""}`} />
);

const Textarea = (p) => (
  <textarea {...p} rows={p.rows || 3} className={`w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:border-[#3d4a2a] focus:outline-none text-[#2d3820] placeholder-[#3d4a2a]/40 ${p.className || ""}`} />
);

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-[#2d3820]/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={onClose}>
      <div className="bg-[#faf6ea] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-[#faf6ea] px-6 pt-6 pb-4 border-b border-[#3d4a2a]/10 flex items-center justify-between">
          <h3 className="font-serif text-2xl text-[#2d3820]">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#3d4a2a]/10"><X size={20} className="text-[#3d4a2a]" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

const Card = ({ children, className = "", onClick }) => (
  <div onClick={onClick} className={`bg-[#faf6ea] rounded-2xl p-5 border border-[#3d4a2a]/10 ${onClick ? "cursor-pointer hover:border-[#3d4a2a]/30 transition-colors" : ""} ${className}`}>
    {children}
  </div>
);

// ---------- Date helpers ----------
const today = () => new Date().toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const fmtDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—";

// ---------- Views ----------

function Dashboard({ data, setView }) {
  const totalSeedlings = data.seedlings.reduce((s, x) => s + Number(x.qty || 0), 0);
  const readySoon = data.seedlings.filter(s => daysBetween(today(), s.ready) <= 7 && daysBetween(today(), s.ready) >= 0).length;
  const totalHives = data.hives.length;
  const totalHoney = data.harvests.reduce((s, h) => s + Number(h.kg || 0), 0);
  const totalAnimals = data.livestock.length;
  const animalsAtTarget = data.livestock.filter(a => Number(a.currentWeight) >= Number(a.targetWeight) * 0.95).length;

  const last30Sales = data.sales
    .filter(s => daysBetween(s.date, today()) <= 30)
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const tiles = [
    { label: "Seedlings", value: totalSeedlings, sub: `${readySoon} ready this week`, icon: Sprout, view: "seedlings", tint: "#6b8c3a" },
    { label: "Hives", value: totalHives, sub: `${totalHoney.toFixed(1)} kg harvested`, icon: Hexagon, view: "hives", tint: "#c9952b" },
    { label: "Livestock", value: totalAnimals, sub: `${animalsAtTarget} near target`, icon: Beef, view: "livestock", tint: "#a04030" },
    { label: "Sales (30d)", value: `$${last30Sales}`, sub: `${data.sales.length} total orders`, icon: DollarSign, view: "sales", tint: "#3d4a2a" },
  ];

  // Today's attention items
  const attention = [];
  data.seedlings.forEach(s => {
    const d = daysBetween(today(), s.ready);
    if (d >= 0 && d <= 3) attention.push({ icon: Sprout, text: `${s.variety} ready in ${d} day${d===1?"":"s"}`, view: "seedlings" });
  });
  data.hives.forEach(h => {
    const since = daysBetween(h.lastInspection, today());
    if (since > 14) attention.push({ icon: Hexagon, text: `${h.name} — inspection due (${since}d)`, view: "hives" });
  });
  data.livestock.forEach(a => {
    if (Number(a.currentWeight) >= Number(a.targetWeight) * 0.95)
      attention.push({ icon: Beef, text: `${a.tag} near target weight`, view: "livestock" });
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#3d4a2a]/60 mb-1">Today · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="font-serif text-4xl text-[#2d3820] leading-tight">Good morning at <em className="text-[#6b8c3a]">KY Farms</em></h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map(t => (
          <Card key={t.label} onClick={() => setView(t.view)} className="relative overflow-hidden">
            <div className="absolute top-3 right-3 opacity-20" style={{ color: t.tint }}>
              <t.icon size={48} strokeWidth={1.5} />
            </div>
            <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">{t.label}</p>
            <p className="font-serif text-4xl text-[#2d3820] mt-1">{t.value}</p>
            <p className="text-xs text-[#3d4a2a]/70 mt-2">{t.sub}</p>
          </Card>
        ))}
      </div>

      {attention.length > 0 && (
        <div>
          <h2 className="font-serif text-xl text-[#2d3820] mb-3 flex items-center gap-2">
            <Sun size={18} className="text-[#c9952b]" /> Needs your attention
          </h2>
          <div className="space-y-2">
            {attention.slice(0, 5).map((a, i) => (
              <Card key={i} onClick={() => setView(a.view)} className="!py-3 flex items-center gap-3">
                <a.icon size={18} className="text-[#6b8c3a] flex-shrink-0" />
                <span className="text-sm text-[#2d3820] flex-1">{a.text}</span>
                <ChevronRight size={18} className="text-[#3d4a2a]/40" />
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SeedlingsView({ data, update }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ variety: "", sown: today(), qty: "", location: "", ready: "", notes: "" });

  const openNew = () => { setForm({ variety: "", sown: today(), qty: "", location: "", ready: "", notes: "" }); setEditing("new"); };
  const openEdit = (s) => { setForm(s); setEditing(s.id); };

  const save = () => {
    if (!form.variety || !form.qty) return;
    if (editing === "new") {
      update("seedlings", [...data.seedlings, { ...form, id: "s" + Date.now() }]);
    } else {
      update("seedlings", data.seedlings.map(s => s.id === editing ? { ...form, id: editing } : s));
    }
    setEditing(null);
  };

  const remove = (id) => { update("seedlings", data.seedlings.filter(s => s.id !== id)); setEditing(null); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl text-[#2d3820]">Seedlings</h1>
          <p className="text-sm text-[#3d4a2a]/70 mt-1">For mom — tap any plant to edit, or add a new batch</p>
        </div>
        <Btn onClick={openNew}><Plus size={18} /> Add</Btn>
      </div>

      {data.seedlings.length === 0 && (
        <Card className="text-center py-12">
          <Leaf size={32} className="mx-auto text-[#6b8c3a]/40 mb-2" />
          <p className="text-[#3d4a2a]/70">No seedlings yet. Tap "Add" to register the first batch.</p>
        </Card>
      )}

      <div className="space-y-3">
        {data.seedlings.map(s => {
          const days = daysBetween(today(), s.ready);
          const status = days < 0 ? "Ready now" : days === 0 ? "Ready today" : `${days}d to ready`;
          const isReady = days <= 7;
          return (
            <Card key={s.id} onClick={() => openEdit(s)}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif text-xl text-[#2d3820]">{s.variety}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3d4a2a]/70 mt-1">
                    <span className="inline-flex items-center gap-1"><Package size={13} /> {s.qty} plants</span>
                    {s.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {s.location}</span>}
                    <span className="inline-flex items-center gap-1"><Calendar size={13} /> sown {fmtDate(s.sown)}</span>
                  </div>
                  {s.notes && <p className="text-xs text-[#3d4a2a]/60 mt-2 italic">"{s.notes}"</p>}
                </div>
                <div className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${isReady ? "bg-[#6b8c3a] text-[#f5efe0]" : "bg-[#e8dfc8] text-[#3d4a2a]"}`}>
                  {status}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "New seedling batch" : "Edit batch"}>
        <Field label="Plant variety"><Input value={form.variety} onChange={e => setForm({...form, variety: e.target.value})} placeholder="e.g. Roma Tomato" /></Field>
        <Field label="Quantity"><Input type="number" value={form.qty} onChange={e => setForm({...form, qty: e.target.value})} placeholder="48" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Sown date"><Input type="date" value={form.sown} onChange={e => setForm({...form, sown: e.target.value})} /></Field>
          <Field label="Ready date"><Input type="date" value={form.ready} onChange={e => setForm({...form, ready: e.target.value})} /></Field>
        </div>
        <Field label="Location"><Input value={form.location} onChange={e => setForm({...form, location: e.target.value})} placeholder="Bench A, greenhouse..." /></Field>
        <Field label="Notes"><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Anything to remember..." /></Field>
        <div className="flex gap-2 mt-6">
          <Btn onClick={save} className="flex-1 justify-center"><Check size={18} /> Save</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => remove(editing)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>
    </div>
  );
}

function HivesView({ data, update }) {
  const [editing, setEditing] = useState(null);
  const [harvestModal, setHarvestModal] = useState(false);
  const [form, setForm] = useState({ name: "", location: "", queenAge: "", lastInspection: today(), health: "Good", notes: "" });
  const [harvestForm, setHarvestForm] = useState({ date: today(), hive: "", kg: "", jars: "", batch: "" });

  const openNew = () => { setForm({ name: "", location: "", queenAge: "", lastInspection: today(), health: "Good", notes: "" }); setEditing("new"); };
  const openEdit = (h) => { setForm(h); setEditing(h.id); };

  const save = () => {
    if (!form.name) return;
    if (editing === "new") update("hives", [...data.hives, { ...form, id: "h" + Date.now() }]);
    else update("hives", data.hives.map(h => h.id === editing ? { ...form, id: editing } : h));
    setEditing(null);
  };
  const remove = (id) => { update("hives", data.hives.filter(h => h.id !== id)); setEditing(null); };

  const saveHarvest = () => {
    if (!harvestForm.hive || !harvestForm.kg) return;
    update("harvests", [...data.harvests, { ...harvestForm, id: "ha" + Date.now() }]);
    setHarvestForm({ date: today(), hive: "", kg: "", jars: "", batch: "" });
    setHarvestModal(false);
  };

  const totalKg = data.harvests.reduce((s, h) => s + Number(h.kg || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-[#2d3820]">Hives & Honey</h1>
          <p className="text-sm text-[#3d4a2a]/70 mt-1">{totalKg.toFixed(1)} kg total harvest</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="soft" onClick={() => setHarvestModal(true)}>Log harvest</Btn>
          <Btn onClick={openNew}><Plus size={18} /></Btn>
        </div>
      </div>

      <div className="space-y-3">
        {data.hives.map(h => {
          const since = daysBetween(h.lastInspection, today());
          const overdue = since > 14;
          return (
            <Card key={h.id} onClick={() => openEdit(h)}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-serif text-xl text-[#2d3820]">{h.name}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3d4a2a]/70 mt-1">
                    {h.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {h.location}</span>}
                    <span>Queen: {h.queenAge}</span>
                    <span>Health: {h.health}</span>
                  </div>
                  {h.notes && <p className="text-xs text-[#3d4a2a]/60 mt-2 italic">"{h.notes}"</p>}
                </div>
                <div className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${overdue ? "bg-[#a04030] text-[#f5efe0]" : "bg-[#e8dfc8] text-[#3d4a2a]"}`}>
                  Last: {since}d ago
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {data.harvests.length > 0 && (
        <div className="pt-2">
          <h2 className="font-serif text-xl text-[#2d3820] mb-3">Recent harvests</h2>
          <div className="space-y-2">
            {data.harvests.slice().reverse().map(h => (
              <Card key={h.id} className="!py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="text-[#2d3820] font-medium">{h.kg} kg · {h.jars} jars</p>
                  <p className="text-xs text-[#3d4a2a]/60">{h.hive} · {fmtDate(h.date)} · Batch {h.batch}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "New hive" : "Edit hive"}>
        <Field label="Hive name"><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Hive #3 — Apple Tree" /></Field>
        <Field label="Location"><Input value={form.location} onChange={e => setForm({...form, location: e.target.value})} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Queen year"><Input value={form.queenAge} onChange={e => setForm({...form, queenAge: e.target.value})} placeholder="2025" /></Field>
          <Field label="Last inspection"><Input type="date" value={form.lastInspection} onChange={e => setForm({...form, lastInspection: e.target.value})} /></Field>
        </div>
        <Field label="Health">
          <select value={form.health} onChange={e => setForm({...form, health: e.target.value})} className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:outline-none text-[#2d3820]">
            <option>Strong</option><option>Good</option><option>Weak</option><option>Concerned</option>
          </select>
        </Field>
        <Field label="Notes"><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></Field>
        <div className="flex gap-2 mt-6">
          <Btn onClick={save} className="flex-1 justify-center"><Check size={18} /> Save</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => remove(editing)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      <Modal open={harvestModal} onClose={() => setHarvestModal(false)} title="Log honey harvest">
        <Field label="Date"><Input type="date" value={harvestForm.date} onChange={e => setHarvestForm({...harvestForm, date: e.target.value})} /></Field>
        <Field label="Hive">
          <select value={harvestForm.hive} onChange={e => setHarvestForm({...harvestForm, hive: e.target.value})} className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:outline-none text-[#2d3820]">
            <option value="">Choose hive...</option>
            {data.hives.map(h => <option key={h.id} value={h.name}>{h.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kilograms"><Input type="number" step="0.1" value={harvestForm.kg} onChange={e => setHarvestForm({...harvestForm, kg: e.target.value})} /></Field>
          <Field label="Jars filled"><Input type="number" value={harvestForm.jars} onChange={e => setHarvestForm({...harvestForm, jars: e.target.value})} /></Field>
        </div>
        <Field label="Batch code"><Input value={harvestForm.batch} onChange={e => setHarvestForm({...harvestForm, batch: e.target.value})} placeholder="B2026-02" /></Field>
        <Btn onClick={saveHarvest} className="w-full justify-center mt-4"><Check size={18} /> Save harvest</Btn>
      </Modal>
    </div>
  );
}

function LivestockView({ data, update }) {
  const [editing, setEditing] = useState(null);
  const [weightModal, setWeightModal] = useState(null);
  const [form, setForm] = useState({ tag: "", breed: "", purchased: today(), purchaseWeight: "", purchaseCost: "", currentWeight: "", targetWeight: "", notes: "" });
  const [weightForm, setWeightForm] = useState({ date: today(), weight: "" });

  const openNew = () => { setForm({ tag: "", breed: "", purchased: today(), purchaseWeight: "", purchaseCost: "", currentWeight: "", targetWeight: "", notes: "" }); setEditing("new"); };
  const openEdit = (a) => { setForm(a); setEditing(a.id); };

  const save = () => {
    if (!form.tag) return;
    if (editing === "new") update("livestock", [...data.livestock, { ...form, id: "l" + Date.now() }]);
    else update("livestock", data.livestock.map(a => a.id === editing ? { ...form, id: editing } : a));
    setEditing(null);
  };
  const remove = (id) => { update("livestock", data.livestock.filter(a => a.id !== id)); setEditing(null); };

  const saveWeight = () => {
    if (!weightForm.weight) return;
    update("weightLogs", [...data.weightLogs, { id: "w" + Date.now(), animalTag: weightModal.tag, ...weightForm }]);
    update("livestock", data.livestock.map(a => a.tag === weightModal.tag ? { ...a, currentWeight: weightForm.weight } : a));
    setWeightForm({ date: today(), weight: "" });
    setWeightModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-[#2d3820]">Livestock</h1>
        <Btn onClick={openNew}><Plus size={18} /> Add</Btn>
      </div>

      <div className="space-y-3">
        {data.livestock.map(a => {
          const gain = Number(a.currentWeight) - Number(a.purchaseWeight);
          const days = daysBetween(a.purchased, today()) || 1;
          const adg = (gain / days).toFixed(2);
          const progress = Math.min(100, (Number(a.currentWeight) / Number(a.targetWeight)) * 100);
          return (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div onClick={() => openEdit(a)} className="flex-1 cursor-pointer">
                  <h3 className="font-serif text-xl text-[#2d3820]">{a.tag} <span className="font-sans text-sm text-[#3d4a2a]/60 font-normal">· {a.breed}</span></h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3d4a2a]/70 mt-1">
                    <span className="inline-flex items-center gap-1"><Weight size={13} /> {a.currentWeight} kg → {a.targetWeight} kg</span>
                    <span className="inline-flex items-center gap-1"><TrendingUp size={13} /> {adg} kg/day avg</span>
                  </div>
                </div>
                <Btn variant="soft" onClick={() => setWeightModal(a)} className="!px-3 !py-2"><Weight size={16} /></Btn>
              </div>
              <div className="h-2 bg-[#e8dfc8] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#6b8c3a] to-[#a0b860] rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex justify-between text-xs text-[#3d4a2a]/60 mt-1.5">
                <span>{progress.toFixed(0)}% to target</span>
                <span>+{gain} kg in {days}d</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "New animal" : "Edit animal"}>
        <Field label="Tag ID"><Input value={form.tag} onChange={e => setForm({...form, tag: e.target.value})} placeholder="C-106" /></Field>
        <Field label="Breed / type"><Input value={form.breed} onChange={e => setForm({...form, breed: e.target.value})} placeholder="Angus steer" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Purchased"><Input type="date" value={form.purchased} onChange={e => setForm({...form, purchased: e.target.value})} /></Field>
          <Field label="Purchase cost ($)"><Input type="number" value={form.purchaseCost} onChange={e => setForm({...form, purchaseCost: e.target.value})} /></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Start wt (kg)"><Input type="number" value={form.purchaseWeight} onChange={e => setForm({...form, purchaseWeight: e.target.value})} /></Field>
          <Field label="Now (kg)"><Input type="number" value={form.currentWeight} onChange={e => setForm({...form, currentWeight: e.target.value})} /></Field>
          <Field label="Target (kg)"><Input type="number" value={form.targetWeight} onChange={e => setForm({...form, targetWeight: e.target.value})} /></Field>
        </div>
        <Field label="Notes"><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></Field>
        <div className="flex gap-2 mt-6">
          <Btn onClick={save} className="flex-1 justify-center"><Check size={18} /> Save</Btn>
          {editing !== "new" && <Btn variant="danger" onClick={() => remove(editing)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      <Modal open={!!weightModal} onClose={() => setWeightModal(null)} title={`Log weight — ${weightModal?.tag}`}>
        <Field label="Date"><Input type="date" value={weightForm.date} onChange={e => setWeightForm({...weightForm, date: e.target.value})} /></Field>
        <Field label="Weight (kg)"><Input type="number" value={weightForm.weight} onChange={e => setWeightForm({...weightForm, weight: e.target.value})} placeholder="385" /></Field>
        <Btn onClick={saveWeight} className="w-full justify-center mt-2"><Check size={18} /> Save</Btn>
      </Modal>
    </div>
  );
}

function SalesView({ data, update }) {
  const [modal, setModal] = useState(false);
  const [tab, setTab] = useState("sales");
  const [form, setForm] = useState({ date: today(), product: "", qty: "", amount: "", customer: "" });
  const [expForm, setExpForm] = useState({ date: today(), category: "Feed", amount: "", notes: "" });

  const saveSale = () => {
    if (!form.product || !form.amount) return;
    update("sales", [...data.sales, { ...form, id: "sa" + Date.now() }]);
    setForm({ date: today(), product: "", qty: "", amount: "", customer: "" });
    setModal(false);
  };
  const saveExp = () => {
    if (!expForm.amount) return;
    update("expenses", [...data.expenses, { ...expForm, id: "e" + Date.now() }]);
    setExpForm({ date: today(), category: "Feed", amount: "", notes: "" });
    setModal(false);
  };

  const totalSales = data.sales.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalExp = data.expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
  const net = totalSales - totalExp;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-[#2d3820]">Sales & Expenses</h1>

      <div className="grid grid-cols-3 gap-2">
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">In</p>
          <p className="font-serif text-2xl text-[#6b8c3a]">${totalSales}</p>
        </Card>
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">Out</p>
          <p className="font-serif text-2xl text-[#a04030]">${totalExp}</p>
        </Card>
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">Net</p>
          <p className="font-serif text-2xl text-[#2d3820]">${net}</p>
        </Card>
      </div>

      <div className="flex gap-2 bg-[#e8dfc8] p-1 rounded-full">
        <button onClick={() => setTab("sales")} className={`flex-1 py-2 rounded-full text-sm font-medium ${tab === "sales" ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"}`}>Sales</button>
        <button onClick={() => setTab("expenses")} className={`flex-1 py-2 rounded-full text-sm font-medium ${tab === "expenses" ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"}`}>Expenses</button>
      </div>

      <Btn onClick={() => setModal(true)} className="w-full justify-center"><Plus size={18} /> Add {tab === "sales" ? "sale" : "expense"}</Btn>

      <div className="space-y-2">
        {tab === "sales" && data.sales.slice().reverse().map(s => (
          <Card key={s.id} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{s.product}</p>
                <p className="text-xs text-[#3d4a2a]/60">{s.qty} units · {s.customer} · {fmtDate(s.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#6b8c3a]">${s.amount}</p>
            </div>
          </Card>
        ))}
        {tab === "expenses" && data.expenses.slice().reverse().map(e => (
          <Card key={e.id} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{e.category}</p>
                <p className="text-xs text-[#3d4a2a]/60">{e.notes} · {fmtDate(e.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#a04030]">-${e.amount}</p>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={tab === "sales" ? "Record sale" : "Record expense"}>
        {tab === "sales" ? (
          <>
            <Field label="Date"><Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></Field>
            <Field label="Product"><Input value={form.product} onChange={e => setForm({...form, product: e.target.value})} placeholder="Roma tomato seedlings" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity"><Input type="number" value={form.qty} onChange={e => setForm({...form, qty: e.target.value})} /></Field>
              <Field label="Amount ($)"><Input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} /></Field>
            </div>
            <Field label="Customer"><Input value={form.customer} onChange={e => setForm({...form, customer: e.target.value})} /></Field>
            <Btn onClick={saveSale} className="w-full justify-center mt-2"><Check size={18} /> Save</Btn>
          </>
        ) : (
          <>
            <Field label="Date"><Input type="date" value={expForm.date} onChange={e => setExpForm({...expForm, date: e.target.value})} /></Field>
            <Field label="Category">
              <select value={expForm.category} onChange={e => setExpForm({...expForm, category: e.target.value})} className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:outline-none text-[#2d3820]">
                <option>Feed</option><option>Seeds</option><option>Jars & supplies</option><option>Medication</option><option>Equipment</option><option>Other</option>
              </select>
            </Field>
            <Field label="Amount ($)"><Input type="number" value={expForm.amount} onChange={e => setExpForm({...expForm, amount: e.target.value})} /></Field>
            <Field label="Notes"><Input value={expForm.notes} onChange={e => setExpForm({...expForm, notes: e.target.value})} /></Field>
            <Btn onClick={saveExp} className="w-full justify-center mt-2"><Check size={18} /> Save</Btn>
          </>
        )}
      </Modal>
    </div>
  );
}

// ---------- Root App ----------
export default function App() {
  const [view, setView] = useState("home");
  const [data, setData] = useState(seedData);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await loadKey("data", null);
      if (stored) setData(stored);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => { if (loaded) saveKey("data", data); }, [data, loaded]);

  const update = (key, value) => setData(d => ({ ...d, [key]: value }));

  const nav = [
    { id: "home", label: "Today", icon: Home },
    { id: "seedlings", label: "Plants", icon: Sprout },
    { id: "hives", label: "Hives", icon: Hexagon },
    { id: "livestock", label: "Animals", icon: Beef },
    { id: "sales", label: "Money", icon: DollarSign },
  ];

  return (
    <div className="min-h-screen bg-[#f5efe0]" style={{
      backgroundImage: "radial-gradient(circle at 20% 10%, #e8dfc8 0%, transparent 40%), radial-gradient(circle at 80% 90%, #dcd0b3 0%, transparent 50%)",
      fontFamily: "ui-sans-serif, system-ui, sans-serif"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Manrope:wght@400;500;600&display=swap');
        .font-serif { font-family: 'Fraunces', Georgia, serif; font-optical-sizing: auto; }
        body, button, input, textarea, select { font-family: 'Manrope', ui-sans-serif, sans-serif; }
      `}</style>

      <header className="px-5 pt-6 pb-3 max-w-2xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-[#3d4a2a] flex items-center justify-center">
            <Leaf size={18} className="text-[#f5efe0]" />
          </div>
          <div>
            <p className="font-serif text-lg text-[#2d3820] leading-none">KY Farms</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#3d4a2a]/60">Field journal</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 pb-32">
        {view === "home" && <Dashboard data={data} setView={setView} />}
        {view === "seedlings" && <SeedlingsView data={data} update={update} />}
        {view === "hives" && <HivesView data={data} update={update} />}
        {view === "livestock" && <LivestockView data={data} update={update} />}
        {view === "sales" && <SalesView data={data} update={update} />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-[#faf6ea]/95 backdrop-blur-md border-t border-[#3d4a2a]/10 px-2 pt-2 pb-3">
        <div className="max-w-2xl mx-auto flex justify-around">
          {nav.map(n => {
            const active = view === n.id;
            return (
              <button key={n.id} onClick={() => setView(n.id)} className={`flex flex-col items-center gap-1 py-2 px-3 rounded-2xl transition-colors ${active ? "text-[#3d4a2a]" : "text-[#3d4a2a]/40"}`}>
                <n.icon size={22} strokeWidth={active ? 2 : 1.5} />
                <span className={`text-[10px] uppercase tracking-wider ${active ? "font-semibold" : ""}`}>{n.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
