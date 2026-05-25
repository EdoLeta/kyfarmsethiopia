"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

interface StoreHeaderProps {
  whatsappUrl: string;
}

const NAV_LINKS = [
  { href: "/store/products", label: "Products" },
  { href: "/store/about",    label: "About" },
  { href: "/store/contact",  label: "Contact" },
] as const;

export function StoreHeader({ whatsappUrl }: StoreHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5ED]/95 backdrop-blur-md border-b border-[#2F3A28]/10">
      <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/store" className="flex items-center gap-2.5 flex-shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="KY Farms logo"
            className="h-8 w-auto flex-shrink-0"
            style={{ mixBlendMode: "multiply" }}
          />
          <div className="leading-none">
            <p className="font-serif text-[1rem] text-[#10210F] leading-tight tracking-tight">KY Farms</p>
            <p className="text-[8px] uppercase tracking-[0.18em] text-[#2F3A28]/50 font-semibold mt-0.5 hidden sm:block">
              Ethiopia
            </p>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden sm:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  active
                    ? "bg-[#2F3A28]/10 text-[#2F3A28]"
                    : "text-[#2F3A28]/70 hover:text-[#2F3A28] hover:bg-[#2F3A28]/5"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right: mobile nav + WhatsApp button */}
        <div className="flex items-center gap-1">
          {/* Mobile nav */}
          <nav className="flex sm:hidden items-center gap-0.5" aria-label="Main navigation">
            {NAV_LINKS.map(({ href, label }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`px-2.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    active
                      ? "bg-[#2F3A28]/10 text-[#2F3A28]"
                      : "text-[#2F3A28]/70 hover:text-[#2F3A28]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* WhatsApp CTA */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contact us on WhatsApp"
            className="ml-1.5 flex items-center gap-1.5 bg-[#25D366] text-white px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all"
          >
            <MessageCircle size={13} strokeWidth={2.5} aria-hidden="true" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>

      </div>
    </header>
  );
}
