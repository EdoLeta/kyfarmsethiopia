import type { Metadata } from "next";
import Link from "next/link";
import {
  PRODUCTS,
  CATEGORY_META,
  AVAILABILITY_STYLES,
  AVAILABILITY_LABELS,
  FARM_CONTACT,
  buildWhatsAppUrl,
  buildGeneralInquiryMessage,
  buildProductInquiryMessage,
} from "@/lib/storeData";

export const metadata: Metadata = {
  title: "KY Farms — Fresh from our family farm in Ethiopia",
};

export default function StorePage() {
  const generalWhatsappUrl = buildWhatsAppUrl(FARM_CONTACT.whatsapp, buildGeneralInquiryMessage());
  const featured = PRODUCTS.filter((p) => p.availability === "available").slice(0, 3);

  return (
    <div>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#F7F5ED] via-[#EEE8D0] to-[#E8DFC0]" />
        {/* Subtle dot texture */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: "radial-gradient(#2F3A28 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
          aria-hidden="true"
        />
        <div className="relative max-w-5xl mx-auto px-5 py-20 sm:py-28">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#5F8D34] font-semibold mb-5">
              Family Farm · Ethiopia
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl text-[#10210F] leading-[1.05] mb-6">
              Farm fresh,<br />family run.
            </h1>
            <p className="text-lg text-[#2F3A28]/65 leading-relaxed mb-8 max-w-xl">
              Fattened livestock, fresh seedlings, ornamental plants, and pure raw honey — grown and raised with care on our family farm.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/store/products"
                className="inline-flex items-center gap-2 bg-[#2F3A28] text-[#F7F5ED] px-7 py-3.5 rounded-full font-semibold text-sm hover:bg-[#10210F] active:scale-95 transition-all shadow-sm"
              >
                Browse Products
              </Link>
              <a
                href={generalWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#2F3A28]/25 text-[#2F3A28] px-7 py-3.5 rounded-full font-semibold text-sm hover:bg-[#2F3A28]/5 active:scale-95 transition-all"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Category cards ────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-6">
          What we grow &amp; raise
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(["livestock", "plants", "honey"] as const).map((cat) => {
            const meta = CATEGORY_META[cat];
            return (
              <Link
                key={cat}
                href={`/store/products?category=${cat}`}
                className="group flex flex-col rounded-2xl overflow-hidden border border-[#2F3A28]/10 bg-[#FFFDF8] hover:border-[#2F3A28]/25 hover:-translate-y-0.5 transition-all"
              >
                {/* Placeholder image — TODO: replace with <img src={...} alt={...} /> */}
                <div
                  className="h-36 flex items-center justify-center text-6xl"
                  style={{ backgroundColor: meta.placeholderBg }}
                  aria-hidden="true"
                >
                  {meta.emoji}
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-xl text-[#10210F] mb-1.5">{meta.label}</h3>
                  <p className="text-sm text-[#2F3A28]/60 leading-relaxed">{meta.shortDesc}</p>
                  <span className="inline-block mt-3 text-xs font-semibold text-[#5F8D34] group-hover:translate-x-0.5 transition-transform">
                    Browse →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── About teaser ─────────────────────────────────────────────────── */}
      <section className="bg-[#2F3A28] text-[#F7F5ED]">
        <div className="max-w-5xl mx-auto px-5 py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#F7F5ED]/35 font-semibold mb-4">
                Our story
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#F7F5ED] mb-5 leading-tight">
                A family farm rooted in Ethiopian tradition
              </h2>
              <p className="text-[#F7F5ED]/65 leading-relaxed mb-6">
                KY Farms is a small family-run operation in Ethiopia. We raise livestock, grow plants and flowers in our nursery, and harvest honey from hives we tend ourselves. Everything is raised and grown by hand, with care.
              </p>
              <Link
                href="/store/about"
                className="text-sm font-semibold text-[#F7F5ED] border border-[#F7F5ED]/25 px-5 py-2.5 rounded-full hover:bg-[#F7F5ED]/10 transition-colors inline-block"
              >
                Learn more →
              </Link>
            </div>

            {/* Trust signals */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: "👨‍👩‍👧‍👦", label: "Family-run",       desc: "Managed personally by our family" },
                { icon: "🌿",         label: "Grown with care",  desc: "Every plant and animal tended personally" },
                { icon: "✅",         label: "Honest quality",   desc: "What you see is what you get" },
                { icon: "📍",         label: "Ethiopia",         desc: "Local farm, local produce" },
              ].map(({ icon, label, desc }) => (
                <div key={label} className="bg-[#F7F5ED]/6 rounded-2xl p-4">
                  <div className="text-2xl mb-2" aria-hidden="true">{icon}</div>
                  <p className="font-semibold text-[#F7F5ED] text-sm mb-0.5">{label}</p>
                  <p className="text-xs text-[#F7F5ED]/45 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured products ─────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 py-16">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-1">
              Available now
            </p>
            <h2 className="font-serif text-3xl text-[#10210F]">Fresh from the farm</h2>
          </div>
          <Link
            href="/store/products"
            className="text-sm font-semibold text-[#5F8D34] hover:text-[#3d6020] transition-colors flex-shrink-0"
          >
            All products →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {featured.map((product, i) => {
            const meta = CATEGORY_META[product.category];
            const inquiryUrl = buildWhatsAppUrl(
              FARM_CONTACT.whatsapp,
              buildProductInquiryMessage(product.name)
            );
            return (
              <div
                key={product.id}
                className="bg-[#FFFDF8] rounded-2xl border border-[#2F3A28]/10 overflow-hidden flex flex-col ky-slide-up"
                style={{ animationDelay: `${i * 0.07}s` }}
              >
                {/* Placeholder image — TODO: replace with real product photo */}
                <Link href={`/store/products/${product.slug}`} tabIndex={-1} aria-hidden="true">
                  <div
                    className="w-full aspect-[4/3] flex items-center justify-center text-5xl sm:text-6xl"
                    style={{ backgroundColor: meta.placeholderBg }}
                  >
                    {meta.emoji}
                  </div>
                </Link>

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${AVAILABILITY_STYLES[product.availability]}`}>
                      {AVAILABILITY_LABELS[product.availability]}
                    </span>
                  </div>

                  <Link href={`/store/products/${product.slug}`}>
                    <h3 className="font-serif text-base sm:text-lg text-[#10210F] mb-1.5 hover:text-[#5F8D34] transition-colors leading-snug">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="text-xs text-[#2F3A28]/60 leading-relaxed mb-3 flex-1 line-clamp-2">
                    {product.shortDescription}
                  </p>

                  <p className="text-sm font-semibold text-[#2F3A28] mb-3">
                    {product.priceETB !== null
                      ? `ETB ${product.priceETB.toLocaleString()}`
                      : "Contact for price"}
                  </p>

                  <a
                    href={inquiryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-[#2F3A28] text-[#F7F5ED] py-2.5 rounded-full text-xs font-semibold hover:bg-[#10210F] active:scale-95 transition-all"
                  >
                    Inquire
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Contact CTA ───────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-5 pb-16">
        <div className="bg-[#FFFDF8] border border-[#2F3A28]/10 rounded-3xl p-8 sm:p-12 text-center">
          <p className="text-4xl mb-4" aria-hidden="true">💬</p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#10210F] mb-3">
            Ready to order or have questions?
          </h2>
          <p className="text-[#2F3A28]/60 mb-8 max-w-sm mx-auto text-sm leading-relaxed">
            The fastest way to reach us is WhatsApp. We respond quickly and are happy to share photos or arrange delivery.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] text-white px-8 py-4 rounded-full font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all shadow-sm text-sm"
            >
              💬 WhatsApp us
            </a>
            <a
              href={`tel:${FARM_CONTACT.phone}`}
              className="inline-flex items-center gap-2 border border-[#2F3A28]/20 text-[#2F3A28] px-8 py-4 rounded-full font-semibold hover:bg-[#2F3A28]/5 active:scale-95 transition-all text-sm"
            >
              📞 Call us
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
