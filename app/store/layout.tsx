import type { Metadata } from "next";
import Link from "next/link";
import { StoreHeader } from "@/components/store/StoreHeader";
import { FARM_CONTACT, buildWhatsAppUrl, buildGeneralInquiryMessage } from "@/lib/storeData";

export const metadata: Metadata = {
  title: {
    default: "KY Farms — Fresh from our family farm in Ethiopia",
    template: "%s | KY Farms",
  },
  description:
    "KY Farms is a family-run farm in Ethiopia offering fattened livestock, fresh seedlings, ornamental plants, and pure raw honey. Order directly via WhatsApp.",
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  const whatsappUrl = buildWhatsAppUrl(FARM_CONTACT.whatsapp, buildGeneralInquiryMessage());

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F5ED]">
      <StoreHeader whatsappUrl={whatsappUrl} />

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#2F3A28] text-[#F7F5ED]">
        <div className="max-w-5xl mx-auto px-5 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">

            {/* Brand */}
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="KY Farms"
                  className="h-9 w-auto brightness-[10] opacity-80"
                />
                <p className="font-serif text-lg text-[#F7F5ED]">KY Farms</p>
              </div>
              <p className="text-sm text-[#F7F5ED]/55 leading-relaxed">
                A family-run farm in Ethiopia. Livestock, plants, flowers, and honey — raised and grown with care.
              </p>
            </div>

            {/* Product links */}
            <div>
              <p className="text-xs uppercase tracking-widest text-[#F7F5ED]/35 mb-4 font-semibold">Products</p>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/store/products?category=livestock" className="text-[#F7F5ED]/65 hover:text-[#F7F5ED] transition-colors">
                    Livestock
                  </Link>
                </li>
                <li>
                  <Link href="/store/products?category=plants" className="text-[#F7F5ED]/65 hover:text-[#F7F5ED] transition-colors">
                    Plants &amp; Flowers
                  </Link>
                </li>
                <li>
                  <Link href="/store/products?category=honey" className="text-[#F7F5ED]/65 hover:text-[#F7F5ED] transition-colors">
                    Honey
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <p className="text-xs uppercase tracking-widest text-[#F7F5ED]/35 mb-4 font-semibold">Contact</p>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F7F5ED]/65 hover:text-[#F7F5ED] transition-colors"
                  >
                    WhatsApp
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${FARM_CONTACT.phone}`}
                    className="text-[#F7F5ED]/65 hover:text-[#F7F5ED] transition-colors"
                  >
                    {FARM_CONTACT.phone}
                  </a>
                </li>
                <li className="text-[#F7F5ED]/35">Ethiopia</li>
              </ul>
            </div>

          </div>

          <div className="mt-10 pt-6 border-t border-[#F7F5ED]/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#F7F5ED]/35">
            <p>© {new Date().getFullYear()} KY Farms. All rights reserved.</p>
            <p>
              <Link href="/store/about" className="hover:text-[#F7F5ED]/60 transition-colors">About</Link>
              {" · "}
              <Link href="/store/contact" className="hover:text-[#F7F5ED]/60 transition-colors">Contact</Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
