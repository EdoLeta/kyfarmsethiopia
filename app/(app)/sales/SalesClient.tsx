"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Empty, Field, Input, Modal, Select } from "@/components/ui";
import { today, fmtDate } from "@/lib/dates";
import { useCurrency } from "@/lib/CurrencyContext";
import { Plus, Check, Trash2, DollarSign } from "lucide-react";
import { offlineInsert } from "@/lib/offlineQueue";
import { useLanguage } from "@/lib/LanguageContext";

type Sale = { id: string; date: string; product: string | null; qty: number | null; amount_etb: number; customer: string | null; category: string | null; notes: string | null };
type Expense = { id: string; date: string; category: string; item_description: string | null; amount_etb: number; notes: string | null };

const EXPENSE_CATEGORIES = ["Feed", "Seeds & Fertilizer", "Hive Equipment", "Fuel", "Veterinary/Medical", "Utilities/Other"];

const emptySale = () => ({ date: today(), product: "", qty: "", amount_etb: "", customer: "", category: "Plants", notes: "" });
const emptyExp = () => ({ date: today(), category: "Feed", item_description: "", amount_etb: "", notes: "" });

export function SalesClient({ farmId, sales: initial, expenses: initialExp, autoOpen }: { farmId: string; sales: Sale[]; expenses: Expense[]; autoOpen?: string }) {
  const [sales, setSales] = useState(initial);
  const [expenses, setExpenses] = useState(initialExp);
  const [tab, setTab] = useState<"sales" | "expenses">("sales");
  const [editing, setEditing] = useState<string | null>(null);
  const [saleForm, setSaleForm] = useState(emptySale());
  const [expForm, setExpForm] = useState(emptyExp());
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const supabase = createClient();
  const router = useRouter();
  const { formatAmount, currency } = useCurrency();
  const { t } = useLanguage();

  useEffect(() => { if (autoOpen === "new") openNewSale(); }, []);

  const sf = (k: string, v: string) => setSaleForm((p) => ({ ...p, [k]: v }));
  const ef = (k: string, v: string) => setExpForm((p) => ({ ...p, [k]: v }));
  const close = () => { setEditing(null); setErrors({}); };

  const openNewSale = () => { setSaleForm(emptySale()); setErrors({}); setEditing("new-sale"); };
  const openNewExp = () => { setExpForm(emptyExp()); setErrors({}); setEditing("new-expense"); };

  const openEditSale = (s: Sale) => {
    setSaleForm({ date: s.date, product: s.product ?? "", qty: String(s.qty ?? ""), amount_etb: String(s.amount_etb), customer: s.customer ?? "", category: s.category ?? "Plants", notes: s.notes ?? "" });
    setErrors({});
    setEditing(s.id);
  };
  const openEditExp = (e: Expense) => {
    setExpForm({ date: e.date, category: e.category, item_description: e.item_description ?? "", amount_etb: String(e.amount_etb), notes: e.notes ?? "" });
    setErrors({});
    setEditing(e.id);
  };

  const isSaleEditing = editing === "new-sale" || sales.some((s) => s.id === editing);
  const isExpEditing = editing === "new-expense" || expenses.some((e) => e.id === editing);

  async function saveSale() {
    const errs: Record<string, string> = {};
    if (!saleForm.amount_etb) errs.amount_etb = "Amount is required";
    else if (Number(saleForm.amount_etb) < 0) errs.amount_etb = "Amount cannot be negative";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    const payload = {
      date: saleForm.date,
      product: saleForm.product || null,
      qty: saleForm.qty ? Number(saleForm.qty) : null,
      amount_etb: Number(saleForm.amount_etb),
      customer: saleForm.customer || null,
      category: saleForm.category || null,
      notes: saleForm.notes || null,
    };
    if (editing === "new-sale") {
      const { data, error, queued } = await offlineInsert<Sale>(supabase, "sales", { ...payload, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setSales((p) => [data, ...p]);
      if (!queued) router.refresh();
      setSaving(false); close(); return;
    } else {
      const { data, error } = await supabase.from("sales").update(payload).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setSales((p) => p.map((s) => s.id === editing ? data : s));
    }
    setSaving(false);
    close();
    router.refresh();
  }

  async function removeSale(id: string) {
    await supabase.from("sales").delete().eq("id", id);
    setSales((p) => p.filter((s) => s.id !== id));
    close();
  }

  async function saveExpense() {
    const errs: Record<string, string> = {};
    if (!expForm.item_description?.trim()) errs.item_description = "Item description is required";
    if (!expForm.amount_etb) errs.amount_etb = "Amount is required";
    else if (Number(expForm.amount_etb) < 0) errs.amount_etb = "Amount cannot be negative";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    const payload = {
      date: expForm.date,
      category: expForm.category,
      item_description: expForm.item_description?.trim() || null,
      amount_etb: Number(expForm.amount_etb),
      notes: expForm.notes || null,
    };
    if (editing === "new-expense") {
      const { data, error, queued } = await offlineInsert<Expense>(supabase, "expenses", { ...payload, farm_id: farmId });
      if (error) { setErrors({ _: error }); setSaving(false); return; }
      if (data) setExpenses((p) => [data, ...p]);
      if (!queued) router.refresh();
      setSaving(false); close(); return;
    } else {
      const { data, error } = await supabase.from("expenses").update(payload).eq("id", editing!).select().single();
      if (error) { setErrors({ _: error.message }); setSaving(false); return; }
      if (data) setExpenses((p) => p.map((e) => e.id === editing ? data : e));
    }
    setSaving(false);
    close();
    router.refresh();
  }

  async function removeExpense(id: string) {
    await supabase.from("expenses").delete().eq("id", id);
    setExpenses((p) => p.filter((e) => e.id !== id));
    close();
  }

  const totalSales = sales.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const totalExp = expenses.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const net = totalSales - totalExp;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-[#2d3820]">Sales & Expenses</h1>

      <div className="grid grid-cols-3 gap-2">
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60 truncate">Sales</p>
          <p className="font-serif text-base sm:text-xl text-[#6b8c3a] truncate">{formatAmount(totalSales)}</p>
        </Card>
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60 truncate">Expenses</p>
          <p className="font-serif text-base sm:text-xl text-[#a04030] truncate">{formatAmount(totalExp)}</p>
        </Card>
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60 truncate">Net</p>
          <p className={`font-serif text-base sm:text-xl truncate ${net >= 0 ? "text-[#2d3820]" : "text-[#a04030]"}`}>{formatAmount(net)}</p>
        </Card>
      </div>

      <div className="flex gap-2 bg-[#e8dfc8] p-1 rounded-full">
        {(["sales", "expenses"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-full text-sm font-medium capitalize transition-all ${tab === t ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <Btn onClick={tab === "sales" ? openNewSale : openNewExp} className="w-full justify-center">
        <Plus size={18} /> Add {tab === "sales" ? "sale" : "expense"}
      </Btn>

      <div className="space-y-2">
        {tab === "sales" && sales.length === 0 && (
          <Empty
            icon={DollarSign}
            message="No sales recorded yet. Add plant, honey, or livestock sales to track income."
            primaryAction={{ label: "Add sale", onClick: openNewSale }}
          />
        )}
        {tab === "sales" && sales.map((s) => (
          <Card key={s.id} onClick={() => openEditSale(s)} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{s.product || s.category || "Sale"}</p>
                <p className="text-xs text-[#3d4a2a]/60">{s.category ? `${s.category} · ` : ""}{fmtDate(s.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#6b8c3a]">{formatAmount(s.amount_etb)}</p>
            </div>
          </Card>
        ))}
        {tab === "expenses" && expenses.length === 0 && (
          <Empty
            icon={DollarSign}
            message="No expenses yet. Track feed, containers, supplies, transport, labor, and equipment costs."
            primaryAction={{ label: "Add expense", onClick: openNewExp }}
          />
        )}
        {tab === "expenses" && expenses.map((e) => (
          <Card key={e.id} onClick={() => openEditExp(e)} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{e.item_description || e.category}</p>
                <p className="text-xs text-[#3d4a2a]/60">{e.category} · {fmtDate(e.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#a04030]">-{formatAmount(e.amount_etb)}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Sale modal */}
      <Modal open={!!editing && isSaleEditing} onClose={close} title={editing === "new-sale" ? t.forms.recordSale : t.forms.editSale}>
        <Field label={`Amount (${currency})`} required error={errors.amount_etb}><Input type="number" min="0" step="0.01" value={saleForm.amount_etb} onChange={(e) => sf("amount_etb", e.target.value)} placeholder="0" /></Field>
        <Field label="Category">
          <Select value={saleForm.category} onChange={(e) => sf("category", e.target.value)}>
            <option>Plants</option>
            <option>Honey</option>
            <option>Livestock</option>
            <option>Other</option>
          </Select>
        </Field>
        <Field label="Date"><Input type="date" value={saleForm.date} onChange={(e) => sf("date", e.target.value)} /></Field>
        <Field label="Related item (optional)"><Input value={saleForm.product} onChange={(e) => sf("product", e.target.value)} placeholder="e.g. Roma tomato seedlings" maxLength={100} /></Field>
        <Field label="Notes"><Input value={saleForm.notes} onChange={(e) => sf("notes", e.target.value)} placeholder="Anything to note…" maxLength={300} /></Field>
        {errors._ && <p className="text-sm text-[#a04030] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveSale} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new-sale" && <Btn variant="danger" onClick={() => removeSale(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      {/* Expense modal */}
      <Modal open={!!editing && isExpEditing} onClose={close} title={editing === "new-expense" ? t.forms.recordExpense : t.forms.editExpense}>
        <Field label="Category">
          <Select value={expForm.category} onChange={(e) => ef("category", e.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Item Description" required error={errors.item_description}><Input value={expForm.item_description} onChange={(e) => ef("item_description", e.target.value)} placeholder="e.g. Chicken feed — 50 kg bag" maxLength={150} /></Field>
        <Field label="Date"><Input type="date" value={expForm.date} onChange={(e) => ef("date", e.target.value)} /></Field>
        <Field label={`Amount (${currency})`} required error={errors.amount_etb}><Input type="number" min="0" step="0.01" value={expForm.amount_etb} onChange={(e) => ef("amount_etb", e.target.value)} placeholder="0" /></Field>
        <Field label="Notes"><Input value={expForm.notes} onChange={(e) => ef("notes", e.target.value)} placeholder="Anything to note…" maxLength={300} /></Field>
        {errors._ && <p className="text-sm text-[#a04030] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveExpense} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new-expense" && <Btn variant="danger" onClick={() => removeExpense(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>
    </div>
  );
}
