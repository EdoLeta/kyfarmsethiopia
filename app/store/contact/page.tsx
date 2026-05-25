import type { Metadata } from "next";
import {
  FARM_CONTACT,
  PRODUCTS,
  buildWhatsAppUrl,
  buildGeneralInquiryMessage,
} from "@/lib/storeData";
import { ContactForm } from "@/components/store/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with KY Farms. Order via WhatsApp, call us, or send an inquiry.",
};

export default function ContactPage() {
  const generalWhatsappUrl = buildWhatsAppUrl(
    FARM_CONTACT.whatsapp,
    buildGeneralInquiryMessage()
  );
  const productNames = PRODUCTS.map((p) => p.name);

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <div className="max-w-xl mx-auto">

        {/* Heading */}
        <p className="text-xs uppercase tracking-[0.2em] text-[#2F3A28]/45 font-semibold mb-1">
          KY Farms
        </p>
        <h1 className="font-serif text-4xl text-[#10210F] mb-3">Get in touch</h1>
        <p className="text-[#2F3A28]/60 mb-10 text-sm leading-relaxed">
          The fastest way to reach us is WhatsApp. We&apos;re happy to answer questions, share photos, or arrange an order.
        </p>

        {/* Quick contact buttons */}
        <div className="grid grid-cols-2 gap-3 mb-12">
          <a
            href={generalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-2 bg-[#25D366] text-white py-7 rounded-2xl font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all"
          >
            <span className="text-3xl" aria-hidden="true">💬</span>
            <span className="text-sm">WhatsApp</span>
          </a>
          <a
            href={`tel:${FARM_CONTACT.phone}`}
            className="flex flex-col items-center justify-center gap-2 border border-[#2F3A28]/20 text-[#2F3A28] py-7 rounded-2xl font-semibold hover:bg-[#2F3A28]/5 active:scale-95 transition-all"
          >
            <span className="text-3xl" aria-hidden="true">📞</span>
            <span className="text-sm">{FARM_CONTACT.phone}</span>
          </a>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 mb-10">
          <div className="flex-1 h-px bg-[#2F3A28]/10" />
          <p className="text-xs text-[#2F3A28]/35 uppercase tracking-widest font-medium flex-shrink-0">
            Or send an inquiry
          </p>
          <div className="flex-1 h-px bg-[#2F3A28]/10" />
        </div>

        {/* Inquiry form — client component, opens WhatsApp on submit */}
        <ContactForm
          whatsappNumber={FARM_CONTACT.whatsapp}
          productNames={productNames}
        />

      </div>
    </div>
  );
}
