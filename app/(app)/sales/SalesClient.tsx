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
type LivestockAnimal = { id: string; tag: string };
type SeedlingItem = { id: string; variety: string };
type HiveItem = { id: string; name: string };
type Expense = { id: string; date: string; category: string; item_description: string | null; amount_etb: number; notes: string | null };

const EXPENSE_CATEGORIES = ["Feed", "Seeds & Fertilizer", "Hive Equipment", "Fuel", "Veterinary/Medical", "Utilities/Other"] as const;
type ExpCat = typeof EXPENSE_CATEGORIES[number];

const emptySale = () => ({ date: today(), product: "", qty: "", amount_etb: "", customer: "", category: "Plants", notes: "" });
const emptyExp = () => ({ date: today(), category: "Feed", item_description: "", amount_etb: "", notes: "" });

export function SalesClient({ farmId, sales: initial, expenses: initialExp, livestock, seedlings, hives, autoOpen, autoAnimal }: { farmId: string; sales: Sale[]; expenses: Expense[]; livestock: LivestockAnimal[]; seedlings: SeedlingItem[]; hives: HiveItem[]; autoOpen?: string; autoAnimal?: string }) {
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

  useEffect(() => {
    if (autoOpen === "new") {
      if (autoAnimal) {
        // Pre-fill as a Livestock sale for the specific animal
        setSaleForm({ ...emptySale(), category: "Livestock", product: autoAnimal });
        setErrors({});
        setEditing("new-sale");
      } else {
        openNewSale();
      }
    }
  }, []);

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

  const expCatLabel = (c: string): string => {
    if (c === "Feed") return t.sales.expCatFeed;
    if (c === "Seeds & Fertilizer") return t.sales.expCatSeeds;
    if (c === "Hive Equipment") return t.sales.expCatHive;
    if (c === "Fuel") return t.sales.expCatFuel;
    if (c === "Veterinary/Medical") return t.sales.expCatVet;
    if (c === "Utilities/Other") return t.sales.expCatUtils;
    return c;
  };

  const saleCatLabel = (c: string): string => {
    if (c === "Plants") return t.sales.catPlants;
    if (c === "Honey") return t.sales.catHoney;
    if (c === "Livestock") return t.sales.catLivestock;
    if (c === "Other") return t.sales.catOther;
    return c;
  };

  async function saveSale() {
    const errs: Record<string, string> = {};
    if (!saleForm.amount_etb) errs.amount_etb = t.forms.errors.amountRequired;
    else if (Number(saleForm.amount_etb) < 0) errs.amount_etb = t.forms.errors.amountNegative;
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
    if (!expForm.item_description?.trim()) errs.item_description = t.forms.errors.itemDescriptionRequired;
    if (!expForm.amount_etb) errs.amount_etb = t.forms.errors.amountRequired;
    else if (Number(expForm.amount_etb) < 0) errs.amount_etb = t.forms.errors.amountNegative;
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
      <h1 className="font-serif text-3xl text-[#10210F]">{t.sales.title}</h1>

      <div className="grid grid-cols-3 gap-2">
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#2F3A28]/60 truncate">{t.sales.salesTab}</p>
          <p className="font-serif text-base sm:text-xl text-[#5F8D34] truncate">{formatAmount(totalSales)}</p>
        </Card>
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#2F3A28]/60 truncate">{t.sales.expensesTab}</p>
          <p className="font-serif text-base sm:text-xl text-[#A94E2D] truncate">{formatAmount(totalExp)}</p>
        </Card>
        <Card className="!p-3 text-center min-w-0">
          <p className="text-xs uppercase tracking-wider text-[#2F3A28]/60 truncate">{t.sales.netLabel}</p>
          <p className={`font-serif text-base sm:text-xl truncate ${net >= 0 ? "text-[#10210F]" : "text-[#A94E2D]"}`}>{formatAmount(net)}</p>
        </Card>
      </div>

      <div className="flex gap-2 bg-[#E8E3D5] p-1 rounded-full">
        {(["sales", "expenses"] as const).map((tabKey) => (
          <button
            key={tabKey}
            onClick={() => setTab(tabKey)}
            className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${tab === tabKey ? "bg-[#FFFDF8] text-[#10210F]" : "text-[#2F3A28]/70"}`}
          >
            {tabKey === "sales" ? t.sales.salesTab : t.sales.expensesTab}
          </button>
        ))}
      </div>

      {((tab === "sales" && sales.length > 0) || (tab === "expenses" && expenses.length > 0)) && (
        <Btn onClick={tab === "sales" ? openNewSale : openNewExp} className="w-full justify-center">
          <Plus size={18} /> {tab === "sales" ? t.sales.addSale : t.sales.addExpense}
        </Btn>
      )}

      <div className="space-y-2">
        {tab === "sales" && sales.length === 0 && (
          <Empty
            icon={DollarSign}
            message={t.sales.emptyMessage}
            primaryAction={{ label: t.sales.addSale, onClick: openNewSale }}
          />
        )}
        {tab === "sales" && sales.map((s, i) => (
          <Card key={s.id} onClick={() => openEditSale(s)} className="!py-3 ky-slide-up" style={{ animationDelay: `${i * 0.05}s` }}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#10210F] font-medium">{s.product || (s.category ? saleCatLabel(s.category) : t.sales.saleDefault)}</p>
                <p className="text-xs text-[#2F3A28]/60">{s.category ? `${saleCatLabel(s.category)} · ` : ""}{fmtDate(s.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#5F8D34]">{formatAmount(s.amount_etb)}</p>
            </div>
          </Card>
        ))}
        {tab === "expenses" && expenses.length === 0 && (
          <Empty
            icon={DollarSign}
            message={t.sales.emptyExpenseMessage}
            primaryAction={{ label: t.sales.addExpense, onClick: openNewExp }}
          />
        )}
        {tab === "expenses" && expenses.map((e, i) => (
          <Card key={e.id} onClick={() => openEditExp(e)} className="!py-3 ky-slide-up" style={{ animationDelay: `${i * 0.05}s` }}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#10210F] font-medium">{e.item_description || expCatLabel(e.category)}</p>
                <p className="text-xs text-[#2F3A28]/60">{expCatLabel(e.category)} · {fmtDate(e.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#A94E2D]">-{formatAmount(e.amount_etb)}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Sale modal */}
      <Modal open={!!editing && isSaleEditing} onClose={close} title={editing === "new-sale" ? t.forms.recordSale : t.forms.editSale}>
        <Field label={t.sales.amountLabel(currency)} required error={errors.amount_etb}><Input type="number" min="0" step="0.01" value={saleForm.amount_etb} onChange={(e) => sf("amount_etb", e.target.value)} placeholder="0" /></Field>
        <Field label={t.sales.categoryLabel}>
          <Select value={saleForm.category} onChange={(e) => { sf("category", e.target.value); sf("product", ""); }}>
            <option value="Plants">{t.sales.catPlants}</option>
            <option value="Honey">{t.sales.catHoney}</option>
            <option value="Livestock">{t.sales.catLivestock}</option>
            <option value="Other">{t.sales.catOther}</option>
          </Select>
        </Field>
        <Field label={t.forms.date}><Input type="date" value={saleForm.date} onChange={(e) => sf("date", e.target.value)} /></Field>
        {saleForm.category === "Plants" && seedlings.length > 0 ? (
          <Field label={t.sales.itemLabel}>
            <Select value={saleForm.product} onChange={(e) => sf("product", e.target.value)}>
              <option value="">{t.sales.selectSeedling}</option>
              {seedlings.map((s) => <option key={s.id} value={s.variety}>{s.variety}</option>)}
            </Select>
          </Field>
        ) : saleForm.category === "Honey" && hives.length > 0 ? (
          <Field label={t.sales.itemLabel}>
            <Select value={saleForm.product} onChange={(e) => sf("product", e.target.value)}>
              <option value="">{t.sales.selectHive}</option>
              {hives.map((h) => <option key={h.id} value={h.name}>{h.name}</option>)}
            </Select>
          </Field>
        ) : saleForm.category === "Livestock" && livestock.length > 0 ? (
          <Field label={t.sales.itemLabel}>
            <Select value={saleForm.product} onChange={(e) => sf("product", e.target.value)}>
              <option value="">{t.sales.selectAnimal}</option>
              {livestock.map((a) => <option key={a.id} value={a.tag}>{a.tag}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label={t.sales.relatedItem}><Input value={saleForm.product} onChange={(e) => sf("product", e.target.value)} placeholder={t.sales.productPlaceholder} maxLength={100} /></Field>
        )}
        <Field label={t.forms.notes}><Input value={saleForm.notes} onChange={(e) => sf("notes", e.target.value)} placeholder={t.forms.anyNotes} maxLength={300} /></Field>
        {errors._ && <p className="text-sm text-[#A94E2D] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveSale} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new-sale" && <Btn variant="danger" onClick={() => removeSale(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>

      {/* Expense modal */}
      <Modal open={!!editing && isExpEditing} onClose={close} title={editing === "new-expense" ? t.forms.recordExpense : t.forms.editExpense}>
        <Field label={t.sales.categoryLabel}>
          <Select value={expForm.category} onChange={(e) => ef("category", e.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{expCatLabel(c)}</option>)}
          </Select>
        </Field>
        <Field label={t.sales.itemDescription} required error={errors.item_description}><Input value={expForm.item_description} onChange={(e) => ef("item_description", e.target.value)} placeholder="e.g. Chicken feed — 50 kg bag" maxLength={150} /></Field>
        <Field label={t.forms.date}><Input type="date" value={expForm.date} onChange={(e) => ef("date", e.target.value)} /></Field>
        <Field label={t.sales.amountLabel(currency)} required error={errors.amount_etb}><Input type="number" min="0" step="0.01" value={expForm.amount_etb} onChange={(e) => ef("amount_etb", e.target.value)} placeholder="0" /></Field>
        <Field label={t.forms.notes}><Input value={expForm.notes} onChange={(e) => ef("notes", e.target.value)} placeholder={t.forms.anyNotes} maxLength={300} /></Field>
        {errors._ && <p className="text-sm text-[#A94E2D] mb-2">{errors._}</p>}
        <div className="flex gap-2 mt-2">
          <Btn onClick={saveExpense} disabled={saving} className="flex-1 justify-center"><Check size={18} /> {saving ? t.forms.saving : t.forms.save}</Btn>
          {editing !== "new-expense" && <Btn variant="danger" onClick={() => removeExpense(editing!)}><Trash2 size={18} /></Btn>}
        </div>
      </Modal>
    </div>
  );
}
