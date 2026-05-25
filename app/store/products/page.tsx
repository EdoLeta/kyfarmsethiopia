import type { Metadata } from "next";
import Link from "next/link";
import {
  PRODUCTS,
  CATEGORY_META,
  AVAILABILITY_LABELS,
  AVAILABILITY_STYLES,
  FARM_CONTACT,
  buildWhatsAppUrl,
  buildProductInquiryMessage,
  type ProductCategory,
} from "@/lib/storeData";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse livestock, plants, flowers, and raw honey from KY Farms — a family farm in Ethiopia.",
};

const CATEGORY_FILTERS = [
  { value: "all",       label: "All" },
  { value: "livestock", label: "🐂 Livestock" },
  { value: "plants",    label: "🌿 Plants" },
  { value: "honey",     label: "🍯 Honey" },
] as const;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const activeCategory = (params.category as ProductCategory | undefined) ?? "all";

  const filtered =
    activeCategory === "all"
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.category === activeCategory);

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">

      {/* Heading */}
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-1">KY Farms</p>
        <h1 className="font-serif text-4xl text-[#10210F]">Our Products</h1>
      </div>

      {/* Category filter chips — horizontal scroll on mobile */}
      <div
        className="flex gap-2 mb-8 overflow-x-auto pb-1 -mx-5 px-5 sm:mx-0 sm:px-0 scrollbar-none"
        role="navigation"
        aria-label="Filter by category"
      >
        {CATEGORY_FILTERS.map(({ value, label }) => {
          const isActive = activeCategory === value;
          const href =
            value === "all" ? "/store/products" : `/store/products?category=${value}`;
          return (
            <Link
              key={value}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                isActive
                  ? "bg-[#2F3A28] text-[#F7F5ED]"
                  : "bg-[#FFFDF8] text-[#2F3A28]/70 border border-[#2F3A28]/15 hover:border-[#2F3A28]/30 hover:text-[#2F3A28]"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="text-center py-16 text-[#2F3A28]/50">
          <p className="text-4xl mb-3" aria-hidden="true">🌱</p>
          <p className="text-sm">No products in this category right now.</p>
          <Link href="/store/contact" className="mt-4 inline-block text-sm font-semibold text-[#5F8D34] hover:underline">
            Contact us to ask →
          </Link>
        </div>
      )}

      {/* Product grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((product, i) => {
            const meta = CATEGORY_META[product.category];
            const inquiryUrl = buildWhatsAppUrl(
              FARM_CONTACT.whatsapp,
              buildProductInquiryMessage(product.name)
            );

            return (
              <article
                key={product.id}
                className="bg-[#FFFDF8] rounded-2xl border border-[#2F3A28]/10 overflow-hidden flex flex-col ky-slide-up"
                style={{ animationDelay: `${i * 0.05}s` }}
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
                  {/* Category + availability */}
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs text-[#2F3A28]/45 font-medium">{meta.label}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${AVAILABILITY_STYLES[product.availability]}`}
                    >
                      {AVAILABILITY_LABELS[product.availability]}
                    </span>
                  </div>

                  <Link href={`/store/products/${product.slug}`}>
                    <h2 className="font-serif text-base sm:text-lg text-[#10210F] mb-1.5 hover:text-[#5F8D34] transition-colors leading-snug">
                      {product.name}
                    </h2>
                  </Link>

                  <p className="text-xs text-[#2F3A28]/60 leading-relaxed mb-3 flex-1 line-clamp-2">
                    {product.shortDescription}
                  </p>

                  {/* Price */}
                  <div className="mb-3">
                    {product.priceETB !== null ? (
                      <p className="text-sm font-semibold text-[#2F3A28]">
                        ETB {product.priceETB.toLocaleString()}
                        <span className="text-xs font-normal text-[#2F3A28]/50 ml-1">
                          {product.priceNote}
                        </span>
                      </p>
                    ) : (
                      <p className="text-sm text-[#2F3A28]/65 italic">Contact for price</p>
                    )}
                  </div>

                  <a
                    href={inquiryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-[#2F3A28] text-[#F7F5ED] py-2.5 rounded-full text-xs font-semibold hover:bg-[#10210F] active:scale-95 transition-all"
                  >
                    Inquire
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

    </div>
  );
}
