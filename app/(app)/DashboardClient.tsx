"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { today, daysBetween } from "@/lib/dates";
import { useCurrency } from "@/lib/CurrencyContext";
import { WeatherWidget } from "@/components/WeatherWidget";
import { getAutomationSettings, AUTOMATION_DEFAULTS } from "@/lib/automationSettings";
import { useLanguage } from "@/lib/LanguageContext";
import { Sprout, Hexagon, Beef, DollarSign, Sun, ChevronRight } from "lucide-react";

type Props = {
  seedlings: { variety: string; qty: number; ready: string | null; sown: string | null; status: string | null }[];
  hives: { name: string; last_inspection: string | null }[];
  harvests: { kg: number }[];
  livestock: { tag: string; current_weight: number | null; target_weight: number | null }[];
  sales: { amount_etb: number; date: string }[];
  expenses: { amount_etb: number; date: string }[];
};

export function DashboardClient({ seedlings, hives, harvests, livestock, sales, expenses }: Props) {
  const { formatAmount } = useCurrency();
  const { t } = useLanguage();
  const [automation] = useState(() =>
    typeof window !== "undefined" ? getAutomationSettings() : AUTOMATION_DEFAULTS
  );
  const totalSeedlings = seedlings.reduce((s, x) => s + Number(x.qty || 0), 0);
  const readySoon = seedlings.filter((s) => {
    if (!s.ready) return false;
    const d = daysBetween(today(), s.ready);
    return d >= 0 && d <= 7;
  }).length;

  const totalHoney = harvests.reduce((s, h) => s + Number(h.kg || 0), 0);
  const weightThreshold = 1 - automation.livestockWeightBuffer / 100;
  const animalsReadyToSell = livestock.filter((a) => a.current_weight && a.target_weight && a.current_weight >= a.target_weight);
  const animalsNearTarget  = livestock.filter((a) => a.current_weight && a.target_weight && a.current_weight >= a.target_weight * weightThreshold && a.current_weight < a.target_weight);

  const last30 = sales.filter((s) => daysBetween(s.date, today()) <= 30);
  const last30Sales = last30.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const last30Count = last30.length;
  const last30Exp = expenses.filter((e) => daysBetween(e.date, today()) <= 30);
  const last30ExpTotal = last30Exp.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const last30Net = last30Sales - last30ExpTotal;

  const tiles = [
    { label: t.nav.plants,  value: totalSeedlings,  sub: `${readySoon} ${t.dashboard.readyThisWeek}`,  action: t.dashboard.viewPlants,  icon: Sprout,    href: "/seedlings", tint: "#5F8D34" },
    { label: t.nav.hives,   value: hives.length,    sub: `${totalHoney.toFixed(1)} ${t.dashboard.kgHarvested}`, action: t.dashboard.viewHives, icon: Hexagon, href: "/hives",     tint: "#C99613" },
    { label: t.nav.animals, value: livestock.length, sub: animalsReadyToSell.length > 0 ? `${animalsReadyToSell.length} ready to sell` : `${animalsNearTarget.length} ${t.dashboard.nearTarget}`, action: t.dashboard.viewAnimals, icon: Beef,   href: "/livestock", tint: "#A94E2D" },
    { label: t.nav.money,   value: `${last30Net >= 0 ? "+" : "−"}${formatAmount(Math.abs(last30Net))}`, sub: `↑ ${formatAmount(last30Sales)} · ↓ ${formatAmount(last30ExpTotal)}`, action: t.dashboard.viewMoney, icon: DollarSign, href: "/sales", tint: "#2F3A28", netPositive: last30Net >= 0 },
  ];

  const attention: { icon: React.ElementType; text: string; href: string; urgent?: boolean; action?: string; actionHref?: string }[] = [];

  seedlings.forEach((s) => {
    // Ready-soon alert
    if (s.ready) {
      const d = daysBetween(today(), s.ready);
      if (d >= 0 && d <= 3) {
        attention.push({ icon: Sprout, text: `${s.variety} ready in ${d} day${d === 1 ? "" : "s"}`, href: "/seedlings" });
      }
    }
    // Moisture / sprout-check alert
    if (automation.seedlingMoistureDays > 0 && s.sown && s.status === "Seedling") {
      const age = daysBetween(s.sown, today());
      if (age >= 0 && age <= automation.seedlingMoistureDays) {
        attention.push({ icon: Sprout, text: `Check moisture — ${s.variety} (sown ${age}d ago)`, href: "/seedlings" });
      }
    }
  });

  hives.forEach((h) => {
    if (!h.last_inspection) {
      attention.push({ icon: Hexagon, text: `${h.name} — never inspected`, href: "/hives" });
      return;
    }
    const since = daysBetween(h.last_inspection, today());
    if (since > automation.hiveInspectionDays) {
      attention.push({ icon: Hexagon, text: `${h.name} — inspection due (${since}d)`, href: "/hives" });
    }
  });

  livestock.forEach((a) => {
    if (!a.current_weight || !a.target_weight) return;
    if (a.current_weight >= a.target_weight) {
      const over = a.current_weight - a.target_weight;
      attention.push({
        icon: Beef,
        text: `${a.tag} reached target weight${over > 0 ? ` (+${over} kg over)` : ""} — ready to sell`,
        href: "/livestock",
        urgent: true,
        action: "Log sale",
        actionHref: `/sales?open=new&animal=${encodeURIComponent(a.tag)}`,
      });
    } else if (a.current_weight >= a.target_weight * weightThreshold) {
      const remaining = Math.round(a.target_weight - a.current_weight);
      attention.push({ icon: Beef, text: `${a.tag} near target weight (${remaining} kg to go)`, href: "/livestock" });
    }
  });

  const [displayValues, setDisplayValues] = useState<(number | string)[]>(tiles.map(() => 0));

  useEffect(() => {
    tiles.forEach((tile, i) => {
      if (typeof tile.value !== "number") {
        setDisplayValues((prev) => { const n = [...prev]; n[i] = tile.value; return n; });
        return;
      }
      const target = tile.value as number;
      const duration = 700;
      const start = performance.now();
      const update = (now: number) => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        setDisplayValues((prev) => { const n = [...prev]; n[i] = Math.round(ease * target); return n; });
        if (p < 1) requestAnimationFrame(update);
      };
      requestAnimationFrame(update);
    });
  }, []);

  const dateStr = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/50 mb-1">{dateStr}</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#10210F] leading-tight">
          Today at <em className="text-[#5F8D34]">KY Farms</em>
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile, i) => (
          <Link key={tile.label} href={tile.href} className="ky-slide-up active:scale-95 transition-transform duration-100 block" style={{ animationDelay: `${i * 0.07}s` }}>
            <Card className="relative overflow-hidden h-full flex flex-col active:bg-[#F7F5ED]" style={{ background: `linear-gradient(145deg, ${tile.tint}0d 0%, #FFFDF8 60%)` }}>
              <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: tile.tint, opacity: 0.55 }} />
              <div className="absolute top-3 right-3" style={{ color: tile.tint, opacity: 0.18 }}>
                <tile.icon size={48} strokeWidth={1.5} />
              </div>
              <p className="text-xs uppercase tracking-wider font-semibold text-[#2F3A28]/50">{tile.label}</p>
              <p className={`font-serif text-3xl mt-1.5 truncate ${"netPositive" in tile ? (tile.netPositive ? "text-[#5F8D34]" : "text-[#A94E2D]") : "text-[#10210F]"}`}>{displayValues[i]}</p>
              <p className="text-xs text-[#2F3A28]/60 mt-1 truncate">{tile.sub}</p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#2F3A28]/8">
                <span className="text-xs font-semibold" style={{ color: tile.tint, opacity: 0.75 }}>{tile.action}</span>
                <ChevronRight size={14} className="text-[#2F3A28]/40" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <WeatherWidget />

      <div>
        <h2 className="font-serif text-xl text-[#10210F] mb-3">{t.dashboard.logTodaysWork}</h2>
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: Sprout,     label: t.dashboard.addPlantBatch,    href: "/seedlings?open=new",  tint: "#5F8D34" },
            { icon: Beef,       label: t.dashboard.addAnimalUpdate,  href: "/livestock?open=new",  tint: "#A94E2D" },
            { icon: Hexagon,    label: t.dashboard.logHoneyHarvest,  href: "/hives?open=harvest",  tint: "#C99613" },
            { icon: DollarSign, label: t.dashboard.addSaleOrExpense, href: "/sales?open=new",      tint: "#2F3A28" },
          ].map((a, i) => (
            <Link key={a.label} href={a.href} className="ky-slide-up active:scale-95 transition-transform duration-100 block" style={{ animationDelay: `${0.28 + i * 0.07}s` }}>
              <div className="bg-[#FFFDF8] rounded-2xl p-4 border border-[#2F3A28]/10 flex items-center gap-3 hover:border-[#2F3A28]/25 hover:shadow-sm transition-all h-full">
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${a.tint}1a`, color: a.tint }}>
                  <a.icon size={19} />
                </div>
                <span className="text-sm font-semibold text-[#10210F] leading-tight">{a.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {attention.length > 0 && (
        <div>
          <h2 className="font-serif text-xl text-[#10210F] mb-3 flex items-center gap-2">
            <Sun size={18} className="text-[#C99613]" /> {t.dashboard.needsAttention}
            {attention.length > 5 && (
              <span className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full bg-[#c9952b]/15 text-[#c9952b]">
                {attention.length}
              </span>
            )}
          </h2>
          <div className="space-y-2">
            {attention.slice(0, 5).map((a, i) => {
              const accentColor = a.icon === Sprout ? "#5F8D34" : a.icon === Hexagon ? "#C99613" : "#A94E2D";
              return a.urgent ? (
                <div key={i} className="rounded-2xl border border-[#c9952b]/30 bg-[#c9952b]/8 px-4 py-3 flex items-center gap-3">
                  <a.icon size={18} className="text-[#c9952b] flex-shrink-0" />
                  <Link href={a.href} className="text-sm font-medium text-[#10210F] flex-1 leading-snug">{a.text}</Link>
                  {a.action && a.actionHref && (
                    <Link href={a.actionHref} className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full bg-[#c9952b] text-white hover:bg-[#b8841f] transition-colors">
                      {a.action}
                    </Link>
                  )}
                </div>
              ) : (
                <Link key={i} href={a.href}>
                  <div
                    className="bg-[#FFFDF8] rounded-2xl border border-[#2F3A28]/10 px-4 py-3.5 flex items-center gap-3 hover:border-[#2F3A28]/25 transition-colors"
                    style={{ borderLeftColor: accentColor, borderLeftWidth: "3px" }}
                  >
                    <a.icon size={18} style={{ color: accentColor }} className="flex-shrink-0" />
                    <span className="text-sm text-[#10210F] flex-1">{a.text}</span>
                    <ChevronRight size={14} className="text-[#2F3A28]/40" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
