"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sprout, Hexagon, Beef, DollarSign, Wand2 } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const nav = [
    { href: "/",          label: t.nav.today,   icon: Home },
    { href: "/seedlings", label: t.nav.plants,  icon: Sprout },
    { href: "/hives",     label: t.nav.hives,   icon: Hexagon },
    { href: "/livestock", label: t.nav.animals, icon: Beef },
    { href: "/sales",     label: t.nav.money,   icon: DollarSign },
  ];

  const logActive = pathname === "/log";

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#FFFDF8]/95 backdrop-blur-md border-t border-[#2F3A28]/10 px-1 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="max-w-2xl mx-auto flex justify-around items-end">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2 px-2 rounded-2xl transition-all active:scale-90 active:opacity-60 select-none ${
                active ? "text-[#2F3A28]" : "text-[#2F3A28]/60"
              }`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${active ? "bg-[#2F3A28]/10" : ""}`}>
                <Icon size={21} strokeWidth={active ? 2 : 1.5} />
              </div>
              <span className={`text-[9px] uppercase tracking-wider ${active ? "font-semibold" : ""}`}>
                {label}
              </span>
            </Link>
          );
        })}

        {/* AI Quick Log — visually distinct primary action */}
        <Link
          href="/log"
          aria-current={logActive ? "page" : undefined}
          className="flex flex-col items-center gap-1 py-1 px-2 select-none active:scale-90 transition-all"
        >
          <div
            className={`p-2 rounded-2xl transition-all ${
              logActive
                ? "bg-[#3d4a2a] text-[#f5efe0] shadow-md"
                : "bg-[#3d4a2a]/90 text-[#f5efe0] shadow-sm hover:bg-[#3d4a2a]"
            }`}
          >
            <Wand2 size={20} strokeWidth={1.75} />
          </div>
          <span className="text-[9px] uppercase tracking-wider text-[#3d4a2a] font-semibold">
            {t.nav.log}
          </span>
        </Link>
      </div>
    </nav>
  );
}
