import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PRODUCTS,
  CATEGORY_META,
  AVAILABILITY_LABELS,
  AVAILABILITY_STYLES,
  FARM_CONTACT,
  buildWhatsAppUrl,
  buildProductInquiryMessage,
  getProductBySlug,
} from "@/lib/storeData";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const meta = CATEGORY_META[product.category];
  const whatsappUrl = buildWhatsAppUrl(
    FARM_CONTACT.whatsapp,
    buildProductInquiryMessage(product.name)
  );
  const related = PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  );

  const updatedDate = new Date(product.updatedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="max-w-5xl mx-auto px-5 py-8">

      {/* Back link */}
      <Link
        href="/store/products"
        className="inline-flex items-center gap-1.5 text-sm text-[#2F3A28]/55 hover:text-[#2F3A28] transition-colors mb-8"
      >
        ← Back to products
      </Link>

      {/* Main layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-14">

        {/* Image */}
        <div>
          {/* Placeholder image — TODO: replace with <img src={product.imageUrl} alt={product.name} className="..."/> */}
          <div
            className="w-full aspect-square rounded-2xl flex items-center justify-center text-9xl"
            style={{ backgroundColor: meta.placeholderBg }}
            aria-label={`${product.name} — ${meta.label}`}
            role="img"
          >
            {meta.emoji}
          </div>
        </div>

        {/* Details */}
        <div>

          {/* Category + availability */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <Link
              href={`/store/products?category=${product.category}`}
              className="text-xs text-[#2F3A28]/50 font-medium uppercase tracking-wider hover:text-[#2F3A28] transition-colors"
            >
              {meta.label}
            </Link>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${AVAILABILITY_STYLES[product.availability]}`}
            >
              {AVAILABILITY_LABELS[product.availability]}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl text-[#10210F] mb-4 leading-tight">
            {product.name}
          </h1>

          {/* Description */}
          <div className="space-y-3 mb-6">
            {product.description.split("\n\n").map((para, i) => (
              <p key={i} className="text-[#2F3A28]/70 leading-relaxed text-sm sm:text-base">
                {para}
              </p>
            ))}
          </div>

          {/* Details table */}
          {product.details.length > 0 && (
            <div className="bg-[#FFFDF8] border border-[#2F3A28]/10 rounded-2xl divide-y divide-[#2F3A28]/8 mb-6">
              {product.details.map(({ label, value }) => (
                <div key={label} className="px-5 py-3 flex items-center justify-between gap-4">
                  <span className="text-xs uppercase tracking-wider text-[#2F3A28]/45 font-medium flex-shrink-0">
                    {label}
                  </span>
                  <span className="text-sm text-[#10210F] font-medium text-right">{value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Price */}
          <div className="mb-6">
            <p className="text-xs uppercase tracking-wider text-[#2F3A28]/45 font-medium mb-1.5">
              Price
            </p>
            {product.priceETB !== null ? (
              <>
                <p className="font-serif text-2xl text-[#10210F]">
                  ETB {product.priceETB.toLocaleString()}
                </p>
                <p className="text-sm text-[#2F3A28]/55 mt-0.5">{product.priceNote}</p>
              </>
            ) : (
              <>
                <p className="font-serif text-xl text-[#2F3A28]/75">Contact for price</p>
                <p className="text-sm text-[#2F3A28]/45 mt-0.5">{product.priceNote}</p>
              </>
            )}
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-[#25D366] text-white py-4 rounded-2xl font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all shadow-sm text-sm"
            >
              💬 Inquire via WhatsApp
            </a>
            <a
              href={`tel:${FARM_CONTACT.phone}`}
              className="flex items-center justify-center gap-2 border border-[#2F3A28]/20 text-[#2F3A28] py-4 rounded-2xl font-semibold hover:bg-[#2F3A28]/5 active:scale-95 transition-all text-sm"
            >
              📞 Call us
            </a>
          </div>

          <p className="text-xs text-[#2F3A28]/35 mt-4 text-center">
            Last updated {updatedDate}
          </p>

        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-16 pt-10 border-t border-[#2F3A28]/10">
          <h2 className="font-serif text-2xl text-[#10210F] mb-5">
            More {meta.label}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {related.map((p) => {
              const m = CATEGORY_META[p.category];
              const iUrl = buildWhatsAppUrl(
                FARM_CONTACT.whatsapp,
                buildProductInquiryMessage(p.name)
              );
              return (
                <div
                  key={p.id}
                  className="bg-[#FFFDF8] rounded-2xl border border-[#2F3A28]/10 overflow-hidden"
                >
                  <Link href={`/store/products/${p.slug}`} tabIndex={-1} aria-hidden="true">
                    <div
                      className="w-full aspect-[4/3] flex items-center justify-center text-5xl"
                      style={{ backgroundColor: m.placeholderBg }}
                    >
                      {m.emoji}
                    </div>
                  </Link>
                  <div className="p-4">
                    <Link href={`/store/products/${p.slug}`}>
                      <h3 className="font-serif text-base text-[#10210F] mb-2 hover:text-[#5F8D34] transition-colors">
                        {p.name}
                      </h3>
                    </Link>
                    <p className="text-sm font-medium text-[#2F3A28] mb-3">
                      {p.priceETB !== null ? `ETB ${p.priceETB.toLocaleString()}` : "Contact for price"}
                    </p>
                    <a
                      href={iUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-center bg-[#2F3A28] text-[#F7F5ED] py-2 rounded-full text-xs font-semibold hover:bg-[#10210F] active:scale-95 transition-all"
                    >
                      Inquire
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
