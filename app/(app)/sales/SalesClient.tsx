"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Field, Input, Modal, Select } from "@/components/ui";
import { today, fmtDate } from "@/lib/dates";
import { formatCurrency } from "@/lib/currency";
import { Plus, Check } from "lucide-react";

type Sale = { id: string; date: string; product: string; qty: number | null; amount_etb: number; customer: string | null };
type Expense = { id: string; date: string; category: string; amount_etb: number; notes: string | null };

const EXPENSE_CATEGORIES = ["Feed", "Seeds", "Jars & supplies", "Medication", "Equipment", "Other"];

export function SalesClient({ farmId, sales: initial, expenses: initialExp }: { farmId: string; sales: Sale[]; expenses: Expense[] }) {
  const [sales, setSales] = useState(initial);
  const [expenses, setExpenses] = useState(initialExp);
  const [tab, setTab] = useState<"sales" | "expenses">("sales");
  const [modal, setModal] = useState(false);
  const [saleForm, setSaleForm] = useState({ date: today(), product: "", qty: "", amount_etb: "", customer: "" });
  const [expForm, setExpForm] = useState({ date: today(), category: "Feed", amount_etb: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const sf = (k: string, v: string) => setSaleForm((p) => ({ ...p, [k]: v }));
  const ef = (k: string, v: string) => setExpForm((p) => ({ ...p, [k]: v }));

  async function saveSale() {
    if (!saleForm.product || !saleForm.amount_etb) return;
    setSaving(true);
    const { data } = await supabase.from("sales").insert({
      farm_id: farmId,
      date: saleForm.date,
      product: saleForm.product,
      qty: saleForm.qty ? Number(saleForm.qty) : null,
      amount_etb: Number(saleForm.amount_etb),
      customer: saleForm.customer || null,
    }).select().single();
    if (data) setSales((p) => [data, ...p]);
    setSaleForm({ date: today(), product: "", qty: "", amount_etb: "", customer: "" });
    setSaving(false);
    setModal(false);
    router.refresh();
  }

  async function saveExpense() {
    if (!expForm.amount_etb) return;
    setSaving(true);
    const { data } = await supabase.from("expenses").insert({
      farm_id: farmId,
      date: expForm.date,
      category: expForm.category,
      amount_etb: Number(expForm.amount_etb),
      notes: expForm.notes || null,
    }).select().single();
    if (data) setExpenses((p) => [data, ...p]);
    setExpForm({ date: today(), category: "Feed", amount_etb: "", notes: "" });
    setSaving(false);
    setModal(false);
    router.refresh();
  }

  const totalSales = sales.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const totalExp = expenses.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const net = totalSales - totalExp;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-3xl text-[#2d3820]">Sales & Expenses</h1>

      <div className="grid grid-cols-3 gap-2">
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">In</p>
          <p className="font-serif text-2xl text-[#6b8c3a]">{formatCurrency(totalSales)}</p>
        </Card>
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">Out</p>
          <p className="font-serif text-2xl text-[#a04030]">{formatCurrency(totalExp)}</p>
        </Card>
        <Card className="!p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">Net</p>
          <p className="font-serif text-2xl text-[#2d3820]">{formatCurrency(net)}</p>
        </Card>
      </div>

      <div className="flex gap-2 bg-[#e8dfc8] p-1 rounded-full">
        {(["sales", "expenses"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-full text-sm font-medium capitalize ${tab === t ? "bg-[#faf6ea] text-[#2d3820]" : "text-[#3d4a2a]/70"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <Btn onClick={() => setModal(true)} className="w-full justify-center">
        <Plus size={18} /> Add {tab === "sales" ? "sale" : "expense"}
      </Btn>

      <div className="space-y-2">
        {tab === "sales" && sales.map((s) => (
          <Card key={s.id} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{s.product}</p>
                <p className="text-xs text-[#3d4a2a]/60">{s.qty ? `${s.qty} units · ` : ""}{s.customer} · {fmtDate(s.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#6b8c3a]">{formatCurrency(s.amount_etb)}</p>
            </div>
          </Card>
        ))}
        {tab === "expenses" && expenses.map((e) => (
          <Card key={e.id} className="!py-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[#2d3820] font-medium">{e.category}</p>
                <p className="text-xs text-[#3d4a2a]/60">{e.notes} · {fmtDate(e.date)}</p>
              </div>
              <p className="font-serif text-xl text-[#a04030]">-{formatCurrency(e.amount_etb)}</p>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={tab === "sales" ? "Record sale" : "Record expense"}>
        {tab === "sales" ? (
          <>
            <Field label="Date"><Input type="date" value={saleForm.date} onChange={(e) => sf("date", e.target.value)} /></Field>
            <Field label="Product"><Input value={saleForm.product} onChange={(e) => sf("product", e.target.value)} placeholder="Roma tomato seedlings" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity"><Input type="number" value={saleForm.qty} onChange={(e) => sf("qty", e.target.value)} /></Field>
              <Field label="Amount (ETB)"><Input type="number" value={saleForm.amount_etb} onChange={(e) => sf("amount_etb", e.target.value)} /></Field>
            </div>
            <Field label="Customer"><Input value={saleForm.customer} onChange={(e) => sf("customer", e.target.value)} /></Field>
            <Btn onClick={saveSale} disabled={saving} className="w-full justify-center mt-2"><Check size={18} /> {saving ? "Saving…" : "Save"}</Btn>
          </>
        ) : (
          <>
            <Field label="Date"><Input type="date" value={expForm.date} onChange={(e) => ef("date", e.target.value)} /></Field>
            <Field label="Category">
              <Select value={expForm.category} onChange={(e) => ef("category", e.target.value)}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Amount (ETB)"><Input type="number" value={expForm.amount_etb} onChange={(e) => ef("amount_etb", e.target.value)} /></Field>
            <Field label="Notes"><Input value={expForm.notes} onChange={(e) => ef("notes", e.target.value)} /></Field>
            <Btn onClick={saveExpense} disabled={saving} className="w-full justify-center mt-2"><Check size={18} /> {saving ? "Saving…" : "Save"}</Btn>
          </>
        )}
      </Modal>
    </div>
  );
}
