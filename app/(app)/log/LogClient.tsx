"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Card, Field, Input, Select } from "@/components/ui";
import { today } from "@/lib/dates";
import { Mic, MicOff, Wand2, CheckCircle, AlertCircle, RotateCcw, ArrowRight } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

// ─── Types ───────────────────────────────────────────────────────────────────

type Livestock = { id: string; tag: string; current_weight?: number | null };
type Hive = { id: string; name: string };
type Seedling = { id: string; variety: string };

type Intent =
  | "expense"
  | "sale"
  | "weight_log"
  | "hive_inspection"
  | "harvest"
  | "seedling_update"
  | "journal";

type AiDraft = {
  intent: Intent;
  fields: Record<string, string | number | null | undefined>;
  confidence: number;
  understood: string;
};

type Step = "idle" | "recording" | "transcribing" | "parsing" | "reviewing" | "saving" | "done";

// ─── Constants ───────────────────────────────────────────────────────────────

const EXPENSE_CATS = [
  "Feed",
  "Seeds & Fertilizer",
  "Hive Equipment",
  "Fuel",
  "Veterinary/Medical",
  "Utilities/Other",
];
const SALE_CATS = ["Plants", "Honey", "Livestock", "Other"];
const HEALTH_OPTIONS = ["Strong", "Good", "Weak", "Concerned"];
const SEEDLING_STATUSES = ["Seedling", "Rooting", "Ready to sell", "Sold"];

const INTENT_LABEL: Record<Intent, string> = {
  expense: "Expense",
  sale: "Sale",
  weight_log: "Weight Log",
  hive_inspection: "Hive Inspection",
  harvest: "Honey Harvest",
  seedling_update: "Seedling Update",
  journal: "Farm Note",
};

const INTENT_COLOR: Record<Intent, string> = {
  expense: "bg-[#a04030]/10 text-[#a04030] border-[#a04030]/20",
  sale: "bg-[#3d4a2a]/10 text-[#3d4a2a] border-[#3d4a2a]/20",
  weight_log: "bg-[#c9952b]/10 text-[#c9952b] border-[#c9952b]/20",
  hive_inspection: "bg-[#c9952b]/10 text-[#c9952b] border-[#c9952b]/20",
  harvest: "bg-[#c9952b]/10 text-[#c9952b] border-[#c9952b]/20",
  seedling_update: "bg-[#6b8c3a]/10 text-[#6b8c3a] border-[#6b8c3a]/20",
  journal: "bg-[#2F3A28]/10 text-[#2F3A28] border-[#2F3A28]/20",
};

const INTENT_HREF: Record<Intent, string> = {
  expense: "/sales",
  sale: "/sales",
  weight_log: "/livestock",
  hive_inspection: "/hives",
  harvest: "/hives",
  seedling_update: "/seedlings",
  journal: "/",
};

// ─── Main component ──────────────────────────────────────────────────────────

export function LogClient({
  farmId,
  livestock,
  hives,
  seedlings,
}: {
  farmId: string;
  livestock: Livestock[];
  hives: Hive[];
  seedlings: Seedling[];
}) {
  const [step, setStep] = useState<Step>("idle");
  const [text, setText] = useState("");
  const [forms, setForms] = useState<Record<string, string>[]>([]);
  const [drafts, setDrafts] = useState<AiDraft[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  // Language used for voice transcription — Whisper needs an explicit hint for Amharic
  const [voiceLang, setVoiceLang] = useState<"en" | "am">("en");

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep the stream alive within this page visit so the browser doesn't
  // re-ask for mic permission on every recording tap.
  const streamRef = useRef<MediaStream | null>(null);

  // Release the mic when the user navigates away
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const supabase = createClient();
  const router = useRouter();
  const { t } = useLanguage();
  const todayStr = today();

  function ff(k: string, v: string, idx: number) {
    setForms((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [k]: v };
      return next;
    });
  }

  // Build the initial editable form state from one AI draft
  function buildInitialForm(d: AiDraft): Record<string, string> {
    const f: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.fields ?? {})) {
      if (v !== null && v !== undefined) f[k] = String(v);
    }
    if (!f.date) f.date = todayStr;
    if (!f.last_inspection_date) f.last_inspection_date = todayStr;

    if (d.intent === "weight_log" && f.livestock_id && !f.livestock_tag) {
      const found = livestock.find((l) => l.id === f.livestock_id);
      if (found) f.livestock_tag = found.tag;
    }
    if (
      (d.intent === "hive_inspection" || d.intent === "harvest") &&
      f.hive_id &&
      !f.hive_name
    ) {
      const found = hives.find((h) => h.id === f.hive_id);
      if (found) f.hive_name = found.name;
    }
    if (d.intent === "seedling_update" && f.seedling_id && !f.variety) {
      const found = seedlings.find((s) => s.id === f.seedling_id);
      if (found) f.variety = found.variety;
    }
    return f;
  }

  // ─── Recording ─────────────────────────────────────────────────────────────

  async function startRecording() {
    setError("");
    try {
      // Reuse existing stream so the browser doesn't ask for permission again
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const stream = streamRef.current;

      // Pick the best supported MIME type — Safari needs mp4, Chrome/Firefox prefer webm
      const mimeType =
        MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" :
        MediaRecorder.isTypeSupported("audio/webm")             ? "audio/webm" :
        MediaRecorder.isTypeSupported("audio/mp4;codecs=mp4a.40.2") ? "audio/mp4;codecs=mp4a.40.2" :
        MediaRecorder.isTypeSupported("audio/mp4")              ? "audio/mp4" :
        "";

      const rec = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        // Stream stays alive — don't stop tracks, so next tap needs no permission dialog
        const actualType = rec.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: actualType });
        await transcribe(blob, actualType, voiceLang);
      };
      rec.start(100);
      mediaRef.current = rec;
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setStep("recording");
    } catch (err) {
      // If the cached stream died (e.g. user revoked permission), clear it and surface the error
      streamRef.current = null;
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError(t.log.micPermissionDenied);
      } else {
        setError("Could not start recording. Try typing instead.");
      }
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    mediaRef.current?.stop();
    setStep("transcribing");
  }

  // ─── Transcription ─────────────────────────────────────────────────────────

  async function transcribe(blob: Blob, mimeType?: string, lang?: string) {
    // Use the correct extension so Whisper knows the format
    const ext = (mimeType ?? blob.type).includes("mp4") ? "m4a" : "webm";
    const fd = new FormData();
    fd.append("audio", blob, `recording.${ext}`);
    if (lang) fd.append("lang", lang);
    const res = await fetch("/api/ai-transcribe", { method: "POST", body: fd });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string; detail?: string };
      if (body.error === "not_configured") {
        setError(t.log.voiceNotConfigured);
      } else if (body.error === "empty_audio") {
        setError("Recording was empty — tap the mic button and speak before stopping.");
      } else {
        // Show the actual Whisper error in parentheses to help with debugging
        const hint = body.detail ? ` (${body.detail.slice(0, 120)})` : "";
        setError(`Transcription failed. Try typing instead.${hint}`);
      }
      setStep("idle");
      return;
    }

    const { text: transcript } = await res.json() as { text: string };
    // Auto-parse immediately — no second tap needed after voice
    setText(transcript);
    await parse(transcript);
  }

  // ─── Parsing ───────────────────────────────────────────────────────────────

  async function parse(override?: string) {
    const txt = (override ?? text).trim();
    if (!txt) return;
    setError("");
    setStep("parsing");

    const res = await fetch("/api/ai-entry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: txt,
        farmContext: { livestock, hives, seedlings },
        today: todayStr,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      setError(body.error === "not_configured" ? t.log.notConfigured : "Parsing failed. Please try again.");
      setStep("idle");
      return;
    }

    const raw = await res.json() as AiDraft | AiDraft[];
    const all: AiDraft[] = Array.isArray(raw) ? raw : [raw];

    // Drop journal entries — keep only actionable records
    const valid = all.filter((d) => d.intent && d.intent !== "journal");
    if (valid.length === 0) {
      // Surface what the AI understood (if anything) to help the user rephrase
      const hint = all[0]?.understood;
      setError(
        hint
          ? `Couldn't draft a record: "${hint}". Try adding amounts, animal names, or record type.`
          : t.log.unknownIntent
      );
      setStep("idle");
      return;
    }

    setForms(valid.map(buildInitialForm));
    setDrafts(valid);
    setStep("reviewing");
  }

  // ─── Saving ────────────────────────────────────────────────────────────────

  async function saveOne(intent: Intent, form: Record<string, string>) {
    if (intent === "expense") {
      const { error: err } = await supabase.from("expenses").insert({
        farm_id: farmId,
        date: form.date || todayStr,
        category: form.category || "Utilities/Other",
        item_description: form.item_description || null,
        amount_etb: parseFloat(form.amount_etb) || 0,
        notes: form.notes || null,
      });
      if (err) throw new Error(err.message);

    } else if (intent === "sale") {
      const { error: err } = await supabase.from("sales").insert({
        farm_id: farmId,
        date: form.date || todayStr,
        product: form.product || null,
        qty: form.qty ? parseInt(form.qty) : null,
        amount_etb: parseFloat(form.amount_etb) || 0,
        category: form.category || "Other",
        customer: form.customer || null,
        notes: form.notes || null,
      });
      if (err) throw new Error(err.message);

    } else if (intent === "weight_log") {
      if (!form.livestock_id) throw new Error("Select an animal first");
      const weight = parseFloat(form.weight_kg);
      if (isNaN(weight) || weight <= 0) throw new Error("Enter a valid weight");

      const { error: e1 } = await supabase.from("weight_logs").insert({
        farm_id: farmId,
        livestock_id: form.livestock_id,
        date: form.date || todayStr,
        weight,
      });
      if (e1) throw new Error(e1.message);
      await supabase
        .from("livestock")
        .update({ current_weight: weight })
        .eq("id", form.livestock_id);

    } else if (intent === "hive_inspection") {
      if (!form.hive_id) throw new Error("Select a hive first");
      const { error: err } = await supabase
        .from("hives")
        .update({
          last_inspection: form.last_inspection_date || todayStr,
          health: form.health || "Good",
          notes: form.notes || null,
        })
        .eq("id", form.hive_id);
      if (err) throw new Error(err.message);

    } else if (intent === "harvest") {
      const kg = parseFloat(form.kg);
      if (isNaN(kg) || kg <= 0) throw new Error("Enter a valid kg amount");
      const { error: err } = await supabase.from("harvests").insert({
        farm_id: farmId,
        hive_id: form.hive_id || null,
        hive_name: form.hive_name || null,
        date: form.date || todayStr,
        kg,
        jars: form.jars ? parseInt(form.jars) : null,
        notes: form.notes || null,
      });
      if (err) throw new Error(err.message);

    } else if (intent === "seedling_update") {
      if (!form.seedling_id) throw new Error("Select a seedling batch first");
      const update: Record<string, unknown> = { notes: form.notes || null };
      if (form.status) update.status = form.status;
      if (form.qty) update.qty = parseInt(form.qty);
      const { error: err } = await supabase
        .from("seedlings")
        .update(update)
        .eq("id", form.seedling_id);
      if (err) throw new Error(err.message);
    }
  }

  async function save() {
    if (!drafts.length) return;
    setError("");
    setStep("saving");

    try {
      // Save each detected record in sequence
      for (let i = 0; i < drafts.length; i++) {
        await saveOne(drafts[i].intent, forms[i]);
      }
      router.refresh();
      if (drafts.length === 1) {
        // Single record: go straight to the relevant page — no extra tap needed
        router.push(INTENT_HREF[drafts[0].intent]);
      } else {
        // Multiple records of different types: show done screen since we can't
        // navigate to several pages at once
        setStep("done");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed. Please try again.");
      setStep("reviewing");
    }
  }

  function reset() {
    setText("");
    setForms([]);
    setDrafts([]);
    setError("");
    setStep("idle");
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  if (step === "done" && drafts.length > 0) {
    const primary = drafts[0];
    const savedLabel =
      drafts.length === 1
        ? `${INTENT_LABEL[primary.intent]} recorded`
        : `${drafts.length} records saved`;
    return (
      <div className="flex flex-col items-center gap-6 pt-12 text-center">
        <div className="w-16 h-16 rounded-full bg-[#3d4a2a]/10 flex items-center justify-center">
          <CheckCircle size={32} className="text-[#3d4a2a]" />
        </div>
        <div>
          <p className="font-serif text-2xl text-[#2F3A28]">{t.log.saved}</p>
          <p className="text-sm text-[#2F3A28]/60 mt-1">{savedLabel}</p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          <Btn variant="ghost" onClick={reset}>
            {t.log.logAnother}
          </Btn>
          <Btn onClick={() => router.push(INTENT_HREF[primary.intent])}>
            {t.log.viewRecord} <ArrowRight size={14} />
          </Btn>
        </div>
      </div>
    );
  }

  if (step === "parsing" || step === "transcribing" || step === "saving") {
    const msg =
      step === "transcribing"
        ? t.log.transcribing
        : step === "parsing"
          ? t.log.parsing
          : t.forms.saving;
    return (
      <div className="flex flex-col items-center gap-4 pt-20">
        <div className="w-10 h-10 rounded-full border-2 border-[#3d4a2a]/20 border-t-[#3d4a2a] animate-spin" />
        <p className="text-[#2F3A28]/60 text-sm">{msg}</p>
      </div>
    );
  }

  if (step === "reviewing" && drafts.length > 0) {
    return (
      <div className="flex flex-col gap-5">
        {/* Section header */}
        <div>
          <p className="text-xs uppercase tracking-wider text-[#2F3A28]/50 font-semibold mb-1">
            {t.log.reviewTitle}
          </p>
          {drafts.length > 1 && (
            <p className="text-sm text-[#2F3A28]/60">
              {drafts.length} records found — review each one below
            </p>
          )}
        </div>

        {/* One card per detected record */}
        {drafts.map((draft, i) => {
          const conf = Math.round(draft.confidence * 100);
          const lowConf = draft.confidence < 0.7;
          const bindFF = (k: string, v: string) => ff(k, v, i);

          return (
            <div key={i} className="flex flex-col gap-3">
              {/* Intent header */}
              <div>
                <p className="text-sm text-[#2F3A28] leading-relaxed">{draft.understood}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${INTENT_COLOR[draft.intent]}`}
                  >
                    {INTENT_LABEL[draft.intent]}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium ${lowConf ? "bg-[#c9952b]/15 text-[#c9952b]" : "bg-[#3d4a2a]/10 text-[#3d4a2a]"}`}
                  >
                    {conf}% {t.log.confidence}
                  </span>
                </div>
                {lowConf && (
                  <p className="mt-1.5 text-xs text-[#c9952b] flex items-center gap-1.5">
                    <AlertCircle size={12} className="flex-shrink-0" />
                    {t.log.lowConfidence}
                  </p>
                )}
              </div>

              {/* Editable form */}
              <Card>
                {draft.intent === "expense" && (
                  <ExpenseForm form={forms[i]} ff={bindFF} />
                )}
                {draft.intent === "sale" && (
                  <SaleForm form={forms[i]} ff={bindFF} />
                )}
                {draft.intent === "weight_log" && (
                  <WeightLogForm form={forms[i]} ff={bindFF} livestock={livestock} />
                )}
                {draft.intent === "hive_inspection" && (
                  <HiveInspectionForm form={forms[i]} ff={bindFF} hives={hives} />
                )}
                {draft.intent === "harvest" && (
                  <HarvestForm form={forms[i]} ff={bindFF} hives={hives} />
                )}
                {draft.intent === "seedling_update" && (
                  <SeedlingUpdateForm form={forms[i]} ff={bindFF} seedlings={seedlings} />
                )}
              </Card>

              {/* Divider between records (not after last) */}
              {i < drafts.length - 1 && (
                <div className="border-t border-[#2F3A28]/10" />
              )}
            </div>
          );
        })}

        {error && (
          <p className="text-xs text-[#a04030] flex items-center gap-1.5">
            <AlertCircle size={12} className="flex-shrink-0" /> {error}
          </p>
        )}

        <div className="flex gap-3">
          <Btn variant="ghost" onClick={reset} className="flex-1">
            <RotateCcw size={13} /> {t.log.tryAgain}
          </Btn>
          <Btn onClick={save} className="flex-1">
            {drafts.length > 1 ? `Confirm ${drafts.length} records` : t.log.confirm}
          </Btn>
        </div>
      </div>
    );
  }

  if (step === "recording") {
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return (
      <div className="flex flex-col items-center gap-8 pt-12">
        <div className="relative flex items-center justify-center">
          <div className="absolute w-28 h-28 rounded-full bg-[#a04030]/15 animate-ping" />
          <div className="relative w-24 h-24 rounded-full bg-[#a04030]/20 flex items-center justify-center z-10">
            <Mic size={36} className="text-[#a04030]" />
          </div>
        </div>
        <p className="font-mono text-3xl text-[#2F3A28] tabular-nums tracking-widest">
          {mins}:{secs}
        </p>
        <p className="text-sm text-[#2F3A28]/60">{t.log.recordingTip}</p>
        <button
          onClick={stopRecording}
          className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#a04030] text-[#F7F5ED] text-sm font-medium hover:bg-[#8a3428] transition-all active:scale-95"
        >
          <MicOff size={16} />
          {t.log.stop}
        </button>
      </div>
    );
  }

  // ── Idle ──
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-serif text-2xl text-[#2F3A28]">{t.log.title}</h1>
        <p className="text-sm text-[#2F3A28]/60 mt-1">{t.log.subtitle}</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3.5 rounded-2xl bg-[#a04030]/8 text-[#a04030] text-sm">
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t.log.placeholder}
        className="w-full min-h-[160px] rounded-2xl border border-[#2F3A28]/15 bg-[#F7F5ED] px-4 py-3.5 text-sm text-[#2F3A28] placeholder-[#2F3A28]/35 resize-none focus:outline-none focus:ring-2 focus:ring-[#3d4a2a]/25"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) parse();
        }}
      />

      {/* Voice language selector — Whisper needs an explicit hint for Amharic */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[#2F3A28]/50 uppercase tracking-wider font-medium">Voice</span>
        <div className="flex rounded-full border border-[#2F3A28]/15 overflow-hidden text-xs font-medium">
          {(["en", "am"] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setVoiceLang(lang)}
              className={`px-3 py-1.5 transition-all ${
                voiceLang === lang
                  ? "bg-[#2F3A28] text-[#F7F5ED]"
                  : "text-[#2F3A28]/60 hover:text-[#2F3A28]"
              }`}
            >
              {lang === "en" ? "English" : "አማርኛ"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={startRecording}
          className="flex items-center gap-2 px-4 py-3 rounded-full border border-[#2F3A28]/20 bg-[#F7F5ED] text-[#2F3A28]/70 text-sm font-medium hover:bg-white hover:text-[#2F3A28] transition-all active:scale-95 select-none"
        >
          <Mic size={16} />
          {t.log.record}
        </button>
        <Btn onClick={() => parse()} disabled={!text.trim()} className="flex-1 justify-center">
          <Wand2 size={14} />
          {t.log.parse}
        </Btn>
      </div>

    </div>
  );
}

// ─── Review sub-forms ────────────────────────────────────────────────────────

function ExpenseForm({
  form,
  ff,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Date">
        <Input type="date" value={form.date ?? ""} onChange={(e) => ff("date", e.target.value)} />
      </Field>
      <Field label="Category">
        <Select value={form.category ?? ""} onChange={(e) => ff("category", e.target.value)}>
          <option value="">Choose…</option>
          {EXPENSE_CATS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Item description">
        <Input
          value={form.item_description ?? ""}
          onChange={(e) => ff("item_description", e.target.value)}
          placeholder="Feed purchase…"
        />
      </Field>
      <Field label="Amount (ETB)">
        <Input
          type="number"
          inputMode="decimal"
          value={form.amount_etb ?? ""}
          onChange={(e) => ff("amount_etb", e.target.value)}
          placeholder="0"
        />
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Optional"
        />
      </Field>
    </div>
  );
}

function SaleForm({
  form,
  ff,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Date">
        <Input type="date" value={form.date ?? ""} onChange={(e) => ff("date", e.target.value)} />
      </Field>
      <Field label="Product">
        <Input
          value={form.product ?? ""}
          onChange={(e) => ff("product", e.target.value)}
          placeholder="Roma tomato seedlings…"
        />
      </Field>
      <Field label="Quantity">
        <Input
          type="number"
          inputMode="numeric"
          value={form.qty ?? ""}
          onChange={(e) => ff("qty", e.target.value)}
          placeholder="Optional"
        />
      </Field>
      <Field label="Amount (ETB)">
        <Input
          type="number"
          inputMode="decimal"
          value={form.amount_etb ?? ""}
          onChange={(e) => ff("amount_etb", e.target.value)}
          placeholder="0"
        />
      </Field>
      <Field label="Category">
        <Select value={form.category ?? ""} onChange={(e) => ff("category", e.target.value)}>
          {SALE_CATS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Customer">
        <Input
          value={form.customer ?? ""}
          onChange={(e) => ff("customer", e.target.value)}
          placeholder="Optional"
        />
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Optional"
        />
      </Field>
    </div>
  );
}

function WeightLogForm({
  form,
  ff,
  livestock,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
  livestock: Livestock[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Animal">
        <Select
          value={form.livestock_id ?? ""}
          onChange={(e) => ff("livestock_id", e.target.value)}
        >
          <option value="">Select animal…</option>
          {livestock.map((l) => (
            <option key={l.id} value={l.id}>
              {l.tag}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Date">
        <Input type="date" value={form.date ?? ""} onChange={(e) => ff("date", e.target.value)} />
      </Field>
      <Field label="Weight (kg)">
        <Input
          type="number"
          inputMode="decimal"
          value={form.weight_kg ?? ""}
          onChange={(e) => ff("weight_kg", e.target.value)}
          placeholder="e.g. 420"
        />
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Optional"
        />
      </Field>
    </div>
  );
}

function HiveInspectionForm({
  form,
  ff,
  hives,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
  hives: Hive[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Hive">
        <Select value={form.hive_id ?? ""} onChange={(e) => ff("hive_id", e.target.value)}>
          <option value="">Select hive…</option>
          {hives.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Inspection date">
        <Input
          type="date"
          value={form.last_inspection_date ?? ""}
          onChange={(e) => ff("last_inspection_date", e.target.value)}
        />
      </Field>
      <Field label="Health">
        <Select value={form.health ?? "Good"} onChange={(e) => ff("health", e.target.value)}>
          {HEALTH_OPTIONS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Observations…"
        />
      </Field>
    </div>
  );
}

function HarvestForm({
  form,
  ff,
  hives,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
  hives: Hive[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Hive">
        <Select value={form.hive_id ?? ""} onChange={(e) => ff("hive_id", e.target.value)}>
          <option value="">Select hive (optional)…</option>
          {hives.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Date">
        <Input type="date" value={form.date ?? ""} onChange={(e) => ff("date", e.target.value)} />
      </Field>
      <Field label="Kilograms">
        <Input
          type="number"
          inputMode="decimal"
          value={form.kg ?? ""}
          onChange={(e) => ff("kg", e.target.value)}
          placeholder="e.g. 4.5"
        />
      </Field>
      <Field label="Jars filled">
        <Input
          type="number"
          inputMode="numeric"
          value={form.jars ?? ""}
          onChange={(e) => ff("jars", e.target.value)}
          placeholder="Optional"
        />
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Optional"
        />
      </Field>
    </div>
  );
}

function SeedlingUpdateForm({
  form,
  ff,
  seedlings,
}: {
  form: Record<string, string>;
  ff: (k: string, v: string) => void;
  seedlings: Seedling[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <Field label="Seedling batch">
        <Select
          value={form.seedling_id ?? ""}
          onChange={(e) => ff("seedling_id", e.target.value)}
        >
          <option value="">Select batch…</option>
          {seedlings.map((s) => (
            <option key={s.id} value={s.id}>
              {s.variety}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="New status">
        <Select value={form.status ?? ""} onChange={(e) => ff("status", e.target.value)}>
          <option value="">No change</option>
          {SEEDLING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Updated quantity">
        <Input
          type="number"
          inputMode="numeric"
          value={form.qty ?? ""}
          onChange={(e) => ff("qty", e.target.value)}
          placeholder="Optional"
        />
      </Field>
      <Field label="Notes">
        <Input
          value={form.notes ?? ""}
          onChange={(e) => ff("notes", e.target.value)}
          placeholder="Observations…"
        />
      </Field>
    </div>
  );
}
