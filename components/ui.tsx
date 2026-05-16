"use client";

import { X } from "lucide-react";
import { ButtonHTMLAttributes, ReactNode } from "react";

// ─── Button ─────────────────────────────────────────────────────────────────

type BtnVariant = "primary" | "ghost" | "danger" | "soft";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  children: ReactNode;
}

const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-[#3d4a2a] text-[#f5efe0] hover:bg-[#2d3820] shadow-sm",
  ghost: "bg-transparent text-[#3d4a2a] hover:bg-[#3d4a2a]/10 border border-[#3d4a2a]/20",
  danger: "bg-[#a04030] text-[#f5efe0] hover:bg-[#802818]",
  soft: "bg-[#e8dfc8] text-[#3d4a2a] hover:bg-[#dcd0b3]",
};

export function Btn({ children, variant = "primary", className = "", ...props }: BtnProps) {
  const base = "px-5 py-3 rounded-full font-medium transition-all active:scale-95 inline-flex items-center gap-2 text-sm tracking-wide";
  return (
    <button {...props} className={`${base} ${btnStyles[variant]} ${className}`}>
      {children}
    </button>
  );
}

// ─── Form fields ─────────────────────────────────────────────────────────────

export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <label className="block mb-4">
      <span className="block text-xs uppercase tracking-[0.15em] text-[#3d4a2a]/70 mb-1.5 font-medium">
        {label}
        {required && <span className="text-[#a04030] ml-1">*</span>}
      </span>
      {children}
      {error && <p className="text-xs text-[#a04030] mt-1.5">{error}</p>}
    </label>
  );
}

const inputClass = "w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:border-[#3d4a2a] focus:outline-none text-[#2d3820] placeholder-[#3d4a2a]/40";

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
      className="w-full px-4 py-3 rounded-xl bg-[#f5efe0] border border-[#3d4a2a]/15 focus:outline-none text-[#2d3820]"
    />
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 bg-[#2d3820]/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-[#faf6ea] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#faf6ea] px-6 pt-6 pb-4 border-b border-[#3d4a2a]/10 flex items-center justify-between">
          <h3 className="font-serif text-2xl text-[#2d3820]">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:bg-[#3d4a2a]/10">
            <X size={20} className="text-[#3d4a2a]" />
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
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      className={`bg-[#faf6ea] rounded-2xl p-5 border border-[#3d4a2a]/10 ${
        onClick ? "cursor-pointer hover:border-[#3d4a2a]/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b8c3a]" : ""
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
      <div className="w-14 h-14 rounded-full bg-[#e8dfc8] flex items-center justify-center mx-auto mb-4">
        <Icon size={26} className="text-[#6b8c3a]/70" />
      </div>
      <p className="text-[#3d4a2a]/70 text-sm leading-relaxed max-w-xs mx-auto">{message}</p>
      {(primaryAction || secondaryAction) && (
        <div className="flex gap-2 justify-center mt-5 flex-wrap">
          {primaryAction && (
            <button
              onClick={primaryAction.onClick}
              className="px-5 py-2.5 rounded-full bg-[#3d4a2a] text-[#f5efe0] text-sm font-medium hover:bg-[#2d3820] active:scale-95 transition-all"
            >
              {primaryAction.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="px-5 py-2.5 rounded-full border border-[#3d4a2a]/25 text-[#3d4a2a] text-sm font-medium hover:bg-[#3d4a2a]/8 active:scale-95 transition-all"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
