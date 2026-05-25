"use client";

import { useState } from "react";

interface ContactFormProps {
  whatsappNumber: string;
  productNames: string[];
}

const inputClass =
  "w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:border-[#2F3A28] focus:outline-none text-[#10210F] placeholder-[#2F3A28]/40 text-sm";

export function ContactForm({ whatsappNumber, productNames }: ContactFormProps) {
  const [name, setName]       = useState("");
  const [contact, setContact] = useState("");
  const [interest, setInterest] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const lines = [
      "Hello KY Farms! 🌿",
      "",
      name    ? `My name is ${name}.`            : null,
      interest ? `I'm interested in: ${interest}` : null,
      message  ? `Message: ${message}`            : null,
      contact  ? `Contact me at: ${contact}`      : null,
    ].filter((l): l is string => l !== null);

    const text = lines.join("\n");
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      <div>
        <label className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
          Your name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Abebe Kebede"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
          Phone or email <span className="text-[#A94E2D]">*</span>
        </label>
        <input
          type="text"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="+251 91 000 0000"
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
          I&apos;m interested in
        </label>
        <select
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:outline-none text-[#10210F] text-sm"
        >
          <option value="">General inquiry</option>
          {productNames.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
          <option value="Other / Not listed">Other / Not listed</option>
        </select>
      </div>

      <div>
        <label className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
          Message
        </label>
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Any details, quantity, or questions..."
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        className="w-full bg-[#25D366] text-white py-4 rounded-2xl font-semibold hover:bg-[#1EB85A] active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
      >
        💬 Send via WhatsApp
      </button>

      <p className="text-xs text-center text-[#2F3A28]/40">
        Tapping the button will open WhatsApp with your message pre-filled.
      </p>

    </form>
  );
}
