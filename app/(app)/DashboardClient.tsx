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
  socialLinks: { instagram: string | null; facebook: string | null; tiktok: string | null };
};

export function DashboardClient({ seedlings, hives, harvests, livestock, sales, socialLinks }: Props) {
  const totalSeedlings = seedlings.reduce((s, x) => s + Number(x.qty || 0), 0);
  const readySoon = seedlings.filter((s) => {
    if (!s.ready) return false;
    const d = daysBetween(today(), s.ready);
    return d >= 0 && d <= 7;
  }).length;

  const totalHoney = harvests.reduce((s, h) => s + Number(h.kg || 0), 0);
  const animalsAtTarget = livestock.filter((a) => a.current_weight && a.target_weight && a.current_weight >= a.target_weight * 0.95).length;

  const last30 = sales.filter((s) => daysBetween(s.date, today()) <= 30);
  const last30Sales = last30.reduce((s, x) => s + Number(x.amount_etb || 0), 0);
  const last30Count = last30.length;

  const tiles = [
    { label: "Plants", value: totalSeedlings, sub: `${readySoon} ready this week`, action: "View plants", icon: Sprout, href: "/seedlings", tint: "#6b8c3a" },
    { label: "Hives", value: hives.length, sub: `${totalHoney.toFixed(1)} kg harvested`, action: "View hives", icon: Hexagon, href: "/hives", tint: "#c9952b" },
    { label: "Livestock", value: livestock.length, sub: `${animalsAtTarget} near target`, action: "View animals", icon: Beef, href: "/livestock", tint: "#a04030" },
    { label: "Money", value: formatCurrency(last30Sales), sub: `${last30Count} sales this month`, action: "View money", icon: DollarSign, href: "/sales", tint: "#3d4a2a" },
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
          Today at <em className="text-[#6b8c3a]">KY Farms</em>
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="active:scale-95 transition-transform duration-100 block">
            <Card className="relative overflow-hidden h-full flex flex-col active:bg-[#f0e8d4]">
              <div className="absolute top-3 right-3 opacity-15" style={{ color: t.tint }}>
                <t.icon size={44} strokeWidth={1.5} />
              </div>
              <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/50">{t.label}</p>
              <p className="font-serif text-3xl text-[#2d3820] mt-1 truncate">{t.value}</p>
              <p className="text-xs text-[#3d4a2a]/60 mt-1">{t.sub}</p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#3d4a2a]/8">
                <span className="text-xs font-medium text-[#3d4a2a]/50">{t.action}</span>
                <ChevronRight size={14} className="text-[#3d4a2a]/40" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div>
        <h2 className="font-serif text-xl text-[#2d3820] mb-3">What happened today?</h2>
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: Sprout,     label: "Add plant batch",    href: "/seedlings?open=new",     tint: "#6b8c3a" },
            { icon: Beef,       label: "Add animal update",  href: "/livestock?open=new",     tint: "#a04030" },
            { icon: Hexagon,    label: "Log honey harvest",  href: "/hives?open=harvest",     tint: "#c9952b" },
            { icon: DollarSign, label: "Add sale / expense", href: "/sales?open=new",         tint: "#3d4a2a" },
          ].map((a) => (
            <Link key={a.label} href={a.href} className="active:scale-95 transition-transform duration-100 block">
              <div className="bg-[#faf6ea] rounded-2xl p-4 border border-[#3d4a2a]/10 flex items-center gap-3 hover:border-[#3d4a2a]/30 transition-colors h-full">
                <div className="w-9 h-9 rounded-full bg-[#e8dfc8] flex items-center justify-center flex-shrink-0" style={{ color: a.tint }}>
                  <a.icon size={18} />
                </div>
                <span className="text-sm font-medium text-[#2d3820] leading-tight">{a.label}</span>
              </div>
            </Link>
          ))}
        </div>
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
      {(socialLinks.instagram || socialLinks.facebook || socialLinks.tiktok) && (
        <div className="flex items-center gap-3 pt-2 pb-2">
          <p className="text-xs uppercase tracking-wider text-[#3d4a2a]/40">Follow us</p>
          <div className="flex gap-2">
            {socialLinks.instagram && (
              <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#e8dfc8] text-[#3d4a2a] hover:bg-[#dcd0b3] transition-colors flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="w-[18px] h-[18px]"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="5"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
              </a>
            )}
            {socialLinks.facebook && (
              <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#e8dfc8] text-[#3d4a2a] hover:bg-[#dcd0b3] transition-colors flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
            )}
            {socialLinks.tiktok && (
              <a href={socialLinks.tiktok} target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#e8dfc8] text-[#3d4a2a] hover:bg-[#dcd0b3] transition-colors flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.32 6.32 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.22 8.22 0 0 0 4.81 1.54V6.78a4.85 4.85 0 0 1-1.04-.09z"/></svg>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
