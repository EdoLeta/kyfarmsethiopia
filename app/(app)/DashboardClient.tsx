"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { today, daysBetween, fmtDate } from "@/lib/dates";
import { formatCurrency } from "@/lib/currency";
import { Sprout, Hexagon, Beef, DollarSign, Sun, ChevronRight } from "lucide-react";

type Props = {
  seedlings: { variety: string; qty: number; ready: string | null }[];
  hives: { name: string; last_inspection: string | null }[];
  harvests: { kg: number }[];
  livestock: { tag: string; current_weight: number | null; target_weight: number | null }[];
  sales: { amount_etb: number; date: string }[];
};

export function DashboardClient({ seedlings, hives, harvests, livestock, sales }: Props) {
  const totalSeedlings = seedlings.reduce((s, x) => s + Number(x.qty || 0), 0);
  const readySoon = seedlings.filter((s) => {
    if (!s.ready) return false;
    const d = daysBetween(today(), s.ready);
    return d >= 0 && d <= 7;
  }).length;

  const totalHoney = harvests.reduce((s, h) => s + Number(h.kg || 0), 0);
  const animalsAtTarget = livestock.filter((a) => a.current_weight && a.target_weight && a.current_weight >= a.target_weight * 0.95).length;

  const last30Sales = sales
    .filter((s) => daysBetween(s.date, today()) <= 30)
    .reduce((s, x) => s + Number(x.amount_etb || 0), 0);

  const tiles = [
    { label: "Seedlings", value: totalSeedlings, sub: `${readySoon} ready this week`, icon: Sprout, href: "/seedlings", tint: "#6b8c3a" },
    { label: "Hives", value: hives.length, sub: `${totalHoney.toFixed(1)} kg harvested`, icon: Hexagon, href: "/hives", tint: "#c9952b" },
    { label: "Livestock", value: livestock.length, sub: `${animalsAtTarget} near target`, icon: Beef, href: "/livestock", tint: "#a04030" },
    { label: "Sales (30d)", value: formatCurrency(last30Sales), sub: `${sales.length} total orders`, icon: DollarSign, href: "/sales", tint: "#3d4a2a" },
  ];

  const attention: { icon: React.ElementType; text: string; href: string }[] = [];

  seedlings.forEach((s) => {
    if (!s.ready) return;
    const d = daysBetween(today(), s.ready);
    if (d >= 0 && d <= 3) {
      attention.push({ icon: Sprout, text: `${s.variety} ready in ${d} day${d === 1 ? "" : "s"}`, href: "/seedlings" });
    }
  });

  hives.forEach((h) => {
    if (!h.last_inspection) {
      attention.push({ icon: Hexagon, text: `${h.name} — never inspected`, href: "/hives" });
      return;
    }
    const since = daysBetween(h.last_inspection, today());
    if (since > 14) {
      attention.push({ icon: Hexagon, text: `${h.name} — inspection due (${since}d)`, href: "/hives" });
    }
  });

  livestock.forEach((a) => {
    if (a.current_weight && a.target_weight && a.current_weight >= a.target_weight * 0.95) {
      attention.push({ icon: Beef, text: `${a.tag} near target weight`, href: "/livestock" });
    }
  });

  const dateStr = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#3d4a2a]/60 mb-1">Today · {dateStr}</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#2d3820] leading-tight">
          Good morning at <em className="text-[#6b8c3a]">KY Farms</em>
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href}>
            <Card className="relative overflow-hidden h-full">
              <div className="absolute top-3 right-3 opacity-20" style={{ color: t.tint }}>
                <t.icon size={48} strokeWidth={1.5} />
              </div>
              <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/60">{t.label}</p>
              <p className="font-serif text-3xl text-[#2d3820] mt-1 truncate">{t.value}</p>
              <p className="text-xs text-[#3d4a2a]/70 mt-2">{t.sub}</p>
            </Card>
          </Link>
        ))}
      </div>

      {attention.length > 0 && (
        <div>
          <h2 className="font-serif text-xl text-[#2d3820] mb-3 flex items-center gap-2">
            <Sun size={18} className="text-[#c9952b]" /> Needs your attention
          </h2>
          <div className="space-y-2">
            {attention.slice(0, 5).map((a, i) => (
              <Link key={i} href={a.href}>
                <Card className="!py-3 flex items-center gap-3">
                  <a.icon size={18} className="text-[#6b8c3a] flex-shrink-0" />
                  <span className="text-sm text-[#2d3820] flex-1">{a.text}</span>
                  <ChevronRight size={18} className="text-[#3d4a2a]/40" />
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
