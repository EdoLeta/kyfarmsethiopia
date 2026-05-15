"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sprout, Hexagon, Beef, DollarSign } from "lucide-react";

const nav = [
  { href: "/", label: "Today", icon: Home },
  { href: "/seedlings", label: "Plants", icon: Sprout },
  { href: "/hives", label: "Hives", icon: Hexagon },
  { href: "/livestock", label: "Animals", icon: Beef },
  { href: "/sales", label: "Money", icon: DollarSign },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#faf6ea]/95 backdrop-blur-md border-t border-[#3d4a2a]/10 px-2 pt-2 pb-3">
      <div className="max-w-2xl mx-auto flex justify-around">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 py-2 px-3 rounded-2xl transition-colors ${
                active ? "text-[#3d4a2a]" : "text-[#3d4a2a]/40"
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2 : 1.5} />
              <span className={`text-[10px] uppercase tracking-wider ${active ? "font-semibold" : ""}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
