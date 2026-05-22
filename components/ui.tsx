"use client";

import { X } from "lucide-react";
import { ButtonHTMLAttributes, ReactNode, useEffect, useState } from "react";

// ─── Button ─────────────────────────────────────────────────────────────────

type BtnVariant = "primary" | "ghost" | "danger" | "soft";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  children: ReactNode;
}

const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-[#2F3A28] text-[#F7F5ED] hover:bg-[#10210F] shadow-sm",
  ghost: "bg-transparent text-[#2F3A28] hover:bg-[#2F3A28]/10 border border-[#2F3A28]/20",
  danger: "bg-[#A94E2D] text-[#F7F5ED] hover:bg-[#8B3020]",
  soft: "bg-[#E8E3D5] text-[#2F3A28] hover:bg-[#E8E3D5]",
};

export function Btn({ children, variant = "primary", className = "", onClick, ...props }: BtnProps) {
  const base = "relative overflow-hidden px-5 py-3 rounded-full font-medium transition-all active:scale-95 inline-flex items-center gap-2 text-sm tracking-wide";

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    // Haptic
    navigator.vibrate?.(10);
    // Ripple
    const btn = e.currentTarget;
    const r = document.createElement("span");
    r.className = "ky-ripple-span";
    const size = Math.max(btn.offsetWidth, btn.offsetHeight);
    const rect = btn.getBoundingClientRect();
    r.style.width = r.style.height = `${size}px`;
    r.style.left = `${e.clientX - rect.left - size / 2}px`;
    r.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(r);
    r.addEventListener("animationend", () => r.remove());
    onClick?.(e);
  }

  return (
    <button {...props} onClick={handleClick} className={`${base} ${btnStyles[variant]} ${className}`}>
      {children}
    </button>
  );
}

// ─── Form fields ─────────────────────────────────────────────────────────────

export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <label className="block mb-4">
      <span className="block text-xs uppercase tracking-[0.15em] text-[#2F3A28]/70 mb-1.5 font-medium">
        {label}
        {required && <span className="text-[#A94E2D] ml-1">*</span>}
      </span>
      {children}
      {error && <p className="text-xs text-[#A94E2D] mt-1.5">{error}</p>}
    </label>
  );
}

const inputClass = "w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:border-[#2F3A28] focus:outline-none text-[#10210F] placeholder-[#2F3A28]/40";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className="w-full px-4 py-3 rounded-xl bg-[#F7F5ED] border border-[#2F3A28]/15 focus:outline-none text-[#10210F]"
    />
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const [mountKey, setMountKey] = useState(0);
  useEffect(() => { if (open) setMountKey((k) => k + 1); }, [open]);
  if (!open) return null;
  return (
    <div
      className="ky-fade-in fixed inset-0 bg-[#10210F]/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        key={mountKey}
        className="ky-spring-up bg-[#FFFDF8] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#FFFDF8] px-6 pt-6 pb-4 border-b border-[#2F3A28]/10 flex items-center justify-between">
          <h3 className="font-serif text-2xl text-[#10210F]">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:bg-[#2F3A28]/10">
            <X size={20} className="text-[#2F3A28]" />
          </button>
        </div>
        <div className="px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

export function Card({
  children,
  className = "",
  onClick,
  style,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      style={style}
      className={`bg-[#FFFDF8] rounded-2xl p-5 border border-[#2F3A28]/10 ${
        onClick ? "cursor-pointer hover:border-[#2F3A28]/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5F8D34]" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

interface EmptyProps {
  icon: React.ElementType;
  message: string;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}

export function Empty({ icon: Icon, message, primaryAction, secondaryAction }: EmptyProps) {
  return (
    <Card className="text-center py-10 px-6">
      <div className="w-14 h-14 rounded-full bg-[#E8E3D5] flex items-center justify-center mx-auto mb-4">
        <Icon size={26} className="text-[#5F8D34]/70" />
      </div>
      <p className="text-[#2F3A28]/70 text-sm leading-relaxed max-w-xs mx-auto">{message}</p>
      {(primaryAction || secondaryAction) && (
        <div className="flex gap-2 justify-center mt-5 flex-wrap">
          {primaryAction && (
            <button
              onClick={primaryAction.onClick}
              className="px-5 py-2.5 rounded-full bg-[#2F3A28] text-[#F7F5ED] text-sm font-medium hover:bg-[#10210F] active:scale-95 transition-all"
            >
              {primaryAction.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="px-5 py-2.5 rounded-full border border-[#2F3A28]/25 text-[#2F3A28] text-sm font-medium hover:bg-[#2F3A28]/8 active:scale-95 transition-all"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
