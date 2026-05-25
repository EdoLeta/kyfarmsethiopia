import type { Metadata } from "next";
import Link from "next/link";
import {
  CATEGORY_META,
  FARM_CONTACT,
  buildWhatsAppUrl,
  buildGeneralInquiryMessage,
} from "@/lib/storeData";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about KY Farms — a family-run farm in Ethiopia raising livestock, growing plants and flowers, and harvesting raw honey.",
};

export default function AboutPage() {
  const whatsappUrl = buildWhatsAppUrl(FARM_CONTACT.whatsapp, buildGeneralInquiryMessage());

  return (
    <div>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#2F3A28]">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "radial-gradient(#F7F5ED 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
          aria-hidden="true"
        />
        <div className="relative max-w-5xl mx-auto px-5 py-20 sm:py-24">
          <p className="text-xs uppercase tracking-[0.22em] text-[#F7F5ED]/35 font-semibold mb-4">
            Our story
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl text-[#F7F5ED] leading-tight mb-5">
            About<br />KY Farms
          </h1>
          <p className="text-lg text-[#F7F5ED]/55 max-w-xl leading-relaxed">
            A small family farm in Ethiopia, growing and raising produce we&apos;re proud of.
          </p>
        </div>
      </section>

      {/* ── Story ─────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-4">
            Who we are
          </p>
          <h2 className="font-serif text-3xl text-[#10210F] mb-6">
            Rooted in Ethiopian farming
          </h2>
          <div className="space-y-5 text-[#2F3A28]/70 leading-relaxed text-[0.95rem]">
            <p>
              KY Farms is a family-run farm based in Ethiopia. We are a small operation focused on doing a few things well: raising healthy livestock, growing fresh seedlings and ornamental plants, and harvesting pure honey from hives we tend ourselves.
            </p>
            <p>
              Our farm is managed by a close family — every animal we raise and every plant we grow is cared for personally. We believe in honest quality: what you see on this website is exactly what you get.
            </p>
            <p>
              We sell directly to customers — no middlemen. You can reach us on WhatsApp or by phone to ask questions, see photos, or place an order. We are happy to accommodate special requests for holidays, events, and bulk orders.
            </p>
          </div>
        </div>
      </section>

      {/* ── What we produce ───────────────────────────────────────────────── */}
      <section className="bg-[#FFFDF8] border-y border-[#2F3A28]/10">
        <div className="max-w-5xl mx-auto px-5 py-16">
          <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-6">
            What we produce
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {(["livestock", "plants", "honey"] as const).map((cat) => {
              const meta = CATEGORY_META[cat];
              return (
                <div
                  key={cat}
                  className="p-6 rounded-2xl bg-[#F7F5ED] border border-[#2F3A28]/10"
                >
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-4"
                    style={{ backgroundColor: meta.placeholderBg }}
                    aria-hidden="true"
                  >
                    {meta.emoji}
                  </div>
                  <h3 className="font-serif text-xl text-[#10210F] mb-2">{meta.label}</h3>
                  <p className="text-sm text-[#2F3A28]/60 leading-relaxed mb-4">{meta.shortDesc}</p>
                  <Link
                    href={`/store/products?category=${cat}`}
                    className="inline-block text-xs font-semibold text-[#5F8D34] hover:text-[#3d6020] transition-colors"
                  >
                    Browse {meta.label} →
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Values ────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-6">
          Our values
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: "👨‍👩‍👧‍👦", title: "Family-run",       desc: "Managed personally by our family" },
            { icon: "🌿",         title: "Grown with care",  desc: "Every product tended by hand" },
            { icon: "🤝",         title: "Honest quality",   desc: "No surprises — just good produce" },
            { icon: "📍",         title: "Ethiopian roots",  desc: "Local farm, local knowledge" },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="bg-[#FFFDF8] border border-[#2F3A28]/10 rounded-2xl p-5"
            >
              <div className="text-3xl mb-3" aria-hidden="true">{icon}</div>
              <h3 className="font-semibold text-[#10210F] text-sm mb-1">{title}</h3>
              <p className="text-xs text-[#2F3A28]/55 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 pb-16">
        <div className="bg-[#2F3A28] rounded-3xl p-10 sm:p-14 text-center">
          <h2 className="font-serif text-3xl text-[#F7F5ED] mb-3">Get in touch</h2>
          <p className="text-[#F7F5ED]/55 mb-8 max-w-xs mx-auto text-sm leading-relaxed">
            We&apos;re happy to answer any questions, share photos, or arrange an order.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#25D366] text-white px-8 py-4 rounded-full font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all text-sm"
            >
              💬 WhatsApp
            </a>
            <a
              href={`tel:${FARM_CONTACT.phone}`}
              className="border border-[#F7F5ED]/25 text-[#F7F5ED] px-8 py-4 rounded-full font-semibold hover:bg-[#F7F5ED]/10 active:scale-95 transition-all text-sm"
            >
              📞 Call
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
