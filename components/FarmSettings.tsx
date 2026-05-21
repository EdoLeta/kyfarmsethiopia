"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Btn, Field, Input, Modal } from "@/components/ui";
import { Settings, Check, LogOut, Download, FolderOpen, HardDrive, ChevronDown } from "lucide-react";
import { useCurrency, type Currency } from "@/lib/CurrencyContext";
import { getAutomationSettings, saveAutomationSettings, AUTOMATION_DEFAULTS, type AutomationSettings } from "@/lib/automationSettings";
import { useLanguage } from "@/lib/LanguageContext";
import type { Language } from "@/lib/i18n";

type BackupRow = Record<string, unknown>;
type BackupFile = {
  version: number;
  exportedAt: string;
  tables: {
    seedlings?: BackupRow[];
    hives?: BackupRow[];
    harvests?: BackupRow[];
    livestock?: BackupRow[];
    sales?: BackupRow[];
    expenses?: BackupRow[];
  };
  settings?: {
    customPlants?: unknown[];
    currency?: string;
  };
};

const TABLE_NAMES = ["seedlings", "hives", "harvests", "livestock", "sales", "expenses"] as const;

export function FarmSettings({ userName, farmId, farmName }: { userName: string; farmId: string; farmName: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(userName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [automation, setAutomation] = useState<AutomationSettings>(() =>
    typeof window !== "undefined" ? getAutomationSettings() : AUTOMATION_DEFAULTS
  );
  const af = (k: keyof AutomationSettings, v: string) => {
    const n = Math.max(0, parseInt(v) || 0);
    setAutomation((p) => ({ ...p, [k]: n }));
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const { currency, setCurrency, rate, rateLoading, rateUpdatedAt } = useCurrency();
  const { language, setLanguage, t } = useLanguage();
  const supabase = createClient();
  const router = useRouter();

  async function save() {
    setSaving(true);
    saveAutomationSettings(automation);
    await supabase.auth.updateUser({ data: { display_name: name.trim() } });
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); setOpen(false); router.refresh(); }, 800);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function exportData() {
    setExporting(true);
    try {
      const results = await Promise.all(
        TABLE_NAMES.map((t) => supabase.from(t).select("*").eq("farm_id", farmId))
      );

      const tables = Object.fromEntries(
        TABLE_NAMES.map((t, i) => [t, results[i].data ?? []])
      );

      const customPlants = localStorage.getItem("ky-farms-custom-plants");
      const backup: BackupFile = {
        version: 1,
        exportedAt: new Date().toISOString(),
        tables,
        settings: {
          customPlants: customPlants ? JSON.parse(customPlants) : [],
          currency: localStorage.getItem("ky-farms-currency") ?? "ETB",
        },
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ky_farms_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      alert(t.settings.exportFailed);
    }
    setExporting(false);
  }

  async function handleImportFile(file: File) {
    if (!confirm(t.settings.importConfirmation)) return;
    let backup: BackupFile;
    try {
      const text = await file.text();
      backup = JSON.parse(text) as BackupFile;
      if (!backup.version || !backup.tables) throw new Error("invalid");
    } catch {
      alert(t.settings.invalidBackupFile);
      return;
    }

    setImporting(true);
    try {
      const strip = (rows: BackupRow[]) =>
        rows.map(({ id: _id, farm_id: _fid, created_at: _ca, ...rest }) => ({
          ...rest,
          farm_id: farmId,
        }));

      await Promise.all(
        TABLE_NAMES
          .filter((t) => (backup.tables[t]?.length ?? 0) > 0)
          .map((t) => supabase.from(t).insert(strip(backup.tables[t]!)))
      );

      if (backup.settings?.customPlants) {
        localStorage.setItem("ky-farms-custom-plants", JSON.stringify(backup.settings.customPlants));
      }
      if (backup.settings?.currency) {
        localStorage.setItem("ky-farms-currency", backup.settings.currency);
      }

      window.location.reload();
    } catch {
      alert(t.settings.importFailed);
      setImporting(false);
    }
  }

  const rateLabel = rate
    ? t.settings.exchangeRate(rate.toFixed(2))
    : rateLoading ? t.settings.fetchingRate : t.settings.rateUnavailable;

  const rateAge = rateUpdatedAt
    ? t.settings.rateUpdatedAt(rateUpdatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
    : null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Settings"
        className="p-2 rounded-full hover:bg-[#2F3A28]/10 transition-colors text-[#2F3A28]/50"
      >
        <Settings size={18} />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t.settings.settings}>
        {/* Name */}
        <Field label={t.settings.yourName}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.settings.nameExample}
            maxLength={60}
          />
        </Field>

        {/* Currency */}
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 font-medium mb-1.5">{t.settings.currency}</p>
          <div className="flex gap-2 bg-[#E8E3D5] p-1 rounded-full mb-2">
            {(["ETB", "USD"] as Currency[]).map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${
                  currency === c ? "bg-[#FFFDF8] text-[#10210F]" : "text-[#2F3A28]/70"
                }`}
              >
                {c === "ETB" ? t.settings.currencyEth : t.settings.currencyUsd}
              </button>
            ))}
          </div>
          {currency === "USD" && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/10">
              <span className="text-sm text-[#10210F] font-medium">{rateLabel}</span>
              {rateAge && <span className="text-xs text-[#2F3A28]/50">{rateAge}</span>}
            </div>
          )}
        </div>

        {/* Language */}
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 font-medium mb-1.5">{t.settings.language}</p>
          <div className="flex gap-2 bg-[#E8E3D5] p-1 rounded-full">
            {(["en", "am"] as Language[]).map((l) => (
              <button
                key={l}
                onClick={() => setLanguage(l)}
                className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${
                  language === l ? "bg-[#FFFDF8] text-[#10210F]" : "text-[#2F3A28]/70"
                }`}
              >
                {l === "en" ? "English" : "አማርኛ"}
              </button>
            ))}
          </div>
        </div>

        {/* Automation */}
        <div className="mb-4">
          <p className="text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 font-medium mb-1.5">{t.settings.automation}</p>
          <div className="rounded-2xl bg-[#F7F5ED] border border-[#2F3A28]/15 divide-y divide-[#2F3A28]/10">
            <div className="flex items-center justify-between px-4 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm text-[#10210F] font-medium">{t.settings.hiveInspectionLabel}</p>
                <p className="text-xs text-[#2F3A28]/50 mt-0.5">{t.settings.hiveInspectionDesc}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  type="number" min="1" max="90"
                  value={automation.hiveInspectionDays}
                  onChange={(e) => af("hiveInspectionDays", e.target.value)}
                  className="w-14 text-center bg-[#E8E3D5] rounded-lg px-2 py-1.5 text-sm font-medium text-[#10210F] border-0 outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
                />
                <span className="text-xs text-[#2F3A28]/60">{t.settings.daysUnit}</span>
              </div>
            </div>

            <div className="flex items-center justify-between px-4 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm text-[#10210F] font-medium">{t.settings.seedlingMoistureLabel}</p>
                <p className="text-xs text-[#2F3A28]/50 mt-0.5">{t.settings.seedlingMoistureDesc}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  type="number" min="0" max="30"
                  value={automation.seedlingMoistureDays}
                  onChange={(e) => af("seedlingMoistureDays", e.target.value)}
                  className="w-14 text-center bg-[#E8E3D5] rounded-lg px-2 py-1.5 text-sm font-medium text-[#10210F] border-0 outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
                />
                <span className="text-xs text-[#2F3A28]/60">{t.settings.daysUnit}</span>
              </div>
            </div>

            <div className="flex items-center justify-between px-4 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm text-[#10210F] font-medium">{t.settings.weightBufferLabel}</p>
                <p className="text-xs text-[#2F3A28]/50 mt-0.5">{t.settings.weightBufferDesc}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  type="number" min="1" max="30"
                  value={automation.livestockWeightBuffer}
                  onChange={(e) => af("livestockWeightBuffer", e.target.value)}
                  className="w-14 text-center bg-[#E8E3D5] rounded-lg px-2 py-1.5 text-sm font-medium text-[#10210F] border-0 outline-none focus:ring-2 focus:ring-[#5F8D34]/40"
                />
                <span className="text-xs text-[#2F3A28]/60">{t.settings.percentUnit}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Data & Backups — collapsed by default */}
        <div className="mb-4">
          <button
            onClick={() => setAdvancedOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#F7F5ED] border border-[#2F3A28]/15 text-sm text-[#2F3A28]/70 hover:bg-[#F7F5ED] transition-colors"
          >
            <span className="font-medium">{t.settings.dataBackups}</span>
            <ChevronDown size={15} className={`transition-transform duration-200 ${advancedOpen ? "rotate-180" : ""}`} />
          </button>

          {advancedOpen && (
            <div className="mt-2 rounded-2xl bg-[#F7F5ED] border border-[#2F3A28]/15 overflow-hidden">
              <button
                onClick={exportData}
                disabled={exporting}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-[#10210F] hover:bg-[#2F3A28]/5 transition-colors disabled:opacity-50 border-b border-[#2F3A28]/10"
              >
                <Download size={16} className="text-[#5F8D34] flex-shrink-0" />
                <span className="flex-1 text-left">{exporting ? t.settings.preparingExport : t.settings.exportFarmData}</span>
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={importing}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-[#10210F] hover:bg-[#2F3A28]/5 transition-colors disabled:opacity-50"
              >
                <FolderOpen size={16} className="text-[#5F8D34] flex-shrink-0" />
                <span className="flex-1 text-left">{importing ? t.settings.restoringData : t.settings.importBackupFile}</span>
              </button>
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-t border-[#2F3A28]/10">
                <HardDrive size={11} className="text-[#2F3A28]/40 flex-shrink-0" />
                <p className="text-[11px] text-[#2F3A28]/50">{t.settings.dataStorageNote}</p>
              </div>
            </div>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImportFile(file);
            e.target.value = "";
          }}
        />

        <Btn onClick={save} disabled={saving} className="w-full justify-center">
          <Check size={18} /> {saved ? t.forms.saved : saving ? t.forms.saving : t.forms.save}
        </Btn>

        <button
          onClick={signOut}
          className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-medium text-[#A94E2D] hover:bg-[#A94E2D]/8 transition-colors"
        >
          <LogOut size={16} /> {t.settings.signOut}
        </button>
      </Modal>
    </>
  );
}
