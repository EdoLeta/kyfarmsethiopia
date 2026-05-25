// TODO: Replace mock data with live Supabase queries once the public store connects
// to the farm management backend. See supabase/schema.sql for the data model.
// Products map to: livestock table (animals), seedlings table (plants), harvests (honey).
// Supabase RLS currently blocks unauthenticated reads — add public SELECT policies or
// an API route proxy when connecting the backend.

export type ProductCategory = "livestock" | "plants" | "honey";
export type AvailabilityStatus = "available" | "limited" | "unavailable" | "seasonal";
export type ProductDetail = { label: string; value: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;        // Supports \n\n paragraph breaks
  availability: AvailabilityStatus;
  priceETB: number | null;    // null = "contact for price"
  priceNote: string;          // e.g. "per 500g jar" or "Contact us for current price"
  details: ProductDetail[];
  tags: string[];
  updatedAt: string;          // ISO date string — shown as "last updated"
};

// TODO: Replace all values below with real contact details before deploying to kyfarmsethiopia.com.
export const FARM_CONTACT = {
  whatsapp: "251911000000",   // International format, no + or spaces
  phone: "+251 91 100 0000",
  email: "info@kyfarmsethiopia.com",
  instagram: "",              // e.g. "kyfarmsethiopia" — leave empty to hide
  location: "Ethiopia",
};

export const CATEGORY_META: Record<
  ProductCategory,
  { label: string; emoji: string; shortDesc: string; placeholderBg: string }
> = {
  livestock: {
    label: "Livestock",
    emoji: "🐂",
    shortDesc: "Fattened oxen, sheep & goats raised with care on our family farm.",
    placeholderBg: "#F5EDD8",
  },
  plants: {
    label: "Plants & Flowers",
    emoji: "🌿",
    shortDesc: "Seedlings and ornamental plants grown in our on-site nursery.",
    placeholderBg: "#DFF0D4",
  },
  honey: {
    label: "Honey",
    emoji: "🍯",
    shortDesc: "Pure, raw Ethiopian honey harvested fresh from our own hives.",
    placeholderBg: "#FFF1CC",
  },
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  available:   "Available",
  limited:     "Limited",
  unavailable: "Out of stock",
  seasonal:    "Seasonal",
};

export const AVAILABILITY_STYLES: Record<AvailabilityStatus, string> = {
  available:   "bg-[#5F8D34]/15 text-[#3d6020]",
  limited:     "bg-[#C99613]/20 text-[#7A5D0D]",
  unavailable: "bg-[#2F3A28]/10 text-[#2F3A28]/60",
  seasonal:    "bg-[#A94E2D]/15 text-[#A94E2D]",
};

// TODO: Replace with real product data fetched from Supabase.
// When connecting the backend, map:
//   livestock → query the `livestock` table (tag, breed, current_weight, notes, photo_url)
//   plants    → query `seedlings` where status = 'Ready to sell'
//   honey     → query `harvests` with available jar count
export const PRODUCTS: Product[] = [
  // ── Livestock ──────────────────────────────────────────────────────────────
  {
    id: "lv-001",
    slug: "fattened-ox",
    name: "Fattened Ox",
    category: "livestock",
    shortDescription: "Well-fed ox ready for market. Raised on quality feed for 5–7 months.",
    description:
      "Our oxen are raised on a carefully managed fattening program. Each animal is fed a balanced diet of grass, hay, and concentrate and monitored weekly to ensure healthy weight gain.\n\nWe track every animal from purchase to market-ready, so you know exactly what you are getting. Advance orders are welcome — contact us to discuss available animals.",
    availability: "available",
    priceETB: null,
    priceNote: "Contact us for current price",
    details: [
      { label: "Estimated weight", value: "380–420 kg" },
      { label: "Fattening period", value: "5–7 months" },
      { label: "Feed", value: "Grass, hay & concentrate" },
      { label: "Health", value: "Regularly monitored" },
    ],
    tags: ["ox", "beef", "fattened"],
    updatedAt: "2026-05-20",
  },
  {
    id: "lv-002",
    slug: "fattened-sheep",
    name: "Fattened Sheep",
    category: "livestock",
    shortDescription: "Market-ready sheep. Ideal for Eid, Christmas, and celebrations.",
    description:
      "Our sheep are raised on quality pasture and supplementary feed. Popular for holidays and family occasions — we recommend placing advance orders to secure your preferred animal, especially during Eid and Christmas.",
    availability: "limited",
    priceETB: null,
    priceNote: "Contact us for current price",
    details: [
      { label: "Estimated weight", value: "35–50 kg" },
      { label: "Feed", value: "Pasture & supplementary" },
      { label: "Note", value: "Advance order recommended" },
    ],
    tags: ["sheep", "lamb", "holiday"],
    updatedAt: "2026-05-18",
  },
  {
    id: "lv-003",
    slug: "fattened-goat",
    name: "Fattened Goat",
    category: "livestock",
    shortDescription: "Healthy, well-fed goats ready for your table.",
    description:
      "Our goats are raised on a combination of grazing and supplementary feed. Healthy, well-kept, and ready for any occasion. Advance orders are welcome.",
    availability: "available",
    priceETB: null,
    priceNote: "Contact us for current price",
    details: [
      { label: "Estimated weight", value: "25–35 kg" },
      { label: "Feed", value: "Grazing & supplementary" },
    ],
    tags: ["goat"],
    updatedAt: "2026-05-15",
  },

  // ── Plants & Flowers ────────────────────────────────────────────────────────
  {
    id: "pl-001",
    slug: "rose-seedlings",
    name: "Rose Seedlings",
    category: "plants",
    shortDescription: "Hardy rose varieties, hardened off and ready to transplant.",
    description:
      "Our rose seedlings are started in a controlled nursery environment, then hardened off before sale. We grow several varieties suited to the Ethiopian climate — ideal for gardens, homes, and landscape projects.\n\nMinimum order of 10 seedlings. Larger bulk orders are welcome — contact us for pricing.",
    availability: "available",
    priceETB: 75,
    priceNote: "per seedling (min. 10)",
    details: [
      { label: "Stage", value: "Ready to transplant" },
      { label: "Varieties", value: "Red, Pink, White, Yellow" },
      { label: "Minimum order", value: "10 seedlings" },
      { label: "Care", value: "Full sun, moderate water" },
    ],
    tags: ["rose", "flower", "ornamental"],
    updatedAt: "2026-05-22",
  },
  {
    id: "pl-002",
    slug: "tomato-seedlings",
    name: "Tomato Seedlings",
    category: "plants",
    shortDescription: "Strong tomato seedlings from our nursery, ready to plant.",
    description:
      "Started from quality seed and grown in our nursery trays. Ready to transplant after 4–6 weeks. Suitable for home gardens and small-scale farming. Large batch orders available with advance notice.",
    availability: "available",
    priceETB: 15,
    priceNote: "per seedling (tray of 50)",
    details: [
      { label: "Stage", value: "4–6 weeks, ready to plant" },
      { label: "Varieties", value: "Roma, Cherry, Beefsteak" },
      { label: "Minimum order", value: "1 tray (50 seedlings)" },
    ],
    tags: ["tomato", "vegetable", "seedling"],
    updatedAt: "2026-05-21",
  },
  {
    id: "pl-003",
    slug: "ornamental-plants",
    name: "Ornamental Plants",
    category: "plants",
    shortDescription: "Potted ornamentals for home and garden. Stock changes seasonally.",
    description:
      "We grow a rotating selection of ornamental plants — potted greens, seasonal flowers, and indoor varieties. Contact us to see what is currently available, as stock changes with the season.",
    availability: "seasonal",
    priceETB: null,
    priceNote: "Prices vary — contact us",
    details: [
      { label: "Selection", value: "Varies by season" },
      { label: "Format", value: "Potted or loose seedlings" },
    ],
    tags: ["ornamental", "indoor", "potted"],
    updatedAt: "2026-05-10",
  },

  // ── Honey ───────────────────────────────────────────────────────────────────
  {
    id: "hn-001",
    slug: "raw-honey-500g",
    name: "Raw Honey — 500g",
    category: "honey",
    shortDescription: "Pure Ethiopian honey, unprocessed and freshly jarred.",
    description:
      "Harvested directly from hives we manage ourselves — no additives, no heating, no processing. The flavor reflects the local wildflowers around our farm. Freshly harvested and carefully jarred.\n\nA genuine taste of Ethiopian honey.",
    availability: "available",
    priceETB: 350,
    priceNote: "per 500g jar",
    details: [
      { label: "Size", value: "500g jar" },
      { label: "Type", value: "Raw & unprocessed" },
      { label: "Origin", value: "KY Farms, Ethiopia" },
      { label: "Shelf life", value: "24 months (sealed)" },
    ],
    tags: ["honey", "raw", "natural"],
    updatedAt: "2026-05-19",
  },
  {
    id: "hn-002",
    slug: "raw-honey-1kg",
    name: "Raw Honey — 1kg",
    category: "honey",
    shortDescription: "1kg of pure Ethiopian honey. Great value for regular use.",
    description:
      "The same pure, raw honey in a larger 1kg jar — ideal for households and food businesses. No additives, no heating. Bulk pricing available for larger orders.",
    availability: "available",
    priceETB: 650,
    priceNote: "per 1kg jar",
    details: [
      { label: "Size", value: "1kg jar" },
      { label: "Type", value: "Raw & unprocessed" },
      { label: "Origin", value: "KY Farms, Ethiopia" },
      { label: "Shelf life", value: "24 months (sealed)" },
    ],
    tags: ["honey", "raw", "bulk"],
    updatedAt: "2026-05-19",
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: ProductCategory): Product[] {
  return PRODUCTS.filter((p) => p.category === category);
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(productName: string): string {
  return `Hello KY Farms! 🌿\n\nI'm interested in: ${productName}\n\nCould you please share more details and availability?`;
}

export function buildGeneralInquiryMessage(): string {
  return `Hello KY Farms! 🌿\n\nI'd like to learn more about your products.`;
}
