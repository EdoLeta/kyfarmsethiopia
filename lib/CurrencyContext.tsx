"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Currency = "ETB" | "USD";

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  rate: number | null;
  rateLoading: boolean;
  rateUpdatedAt: Date | null;
  formatAmount: (etb: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "ETB",
  setCurrency: () => {},
  rate: null,
  rateLoading: false,
  rateUpdatedAt: null,
  formatAmount: (etb) => `ETB ${etb.toLocaleString("en-US")}`,
});

const RATE_CACHE_KEY = "ky-farms-fx-rate";
const PREF_KEY = "ky-farms-currency";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("ETB");
  const [rate, setRate] = useState<number | null>(null);
  const [rateUpdatedAt, setRateUpdatedAt] = useState<Date | null>(null);
  const [rateLoading, setRateLoading] = useState(false);

  useEffect(() => {
    const pref = localStorage.getItem(PREF_KEY);
    if (pref === "USD" || pref === "ETB") setCurrencyState(pref as Currency);

    try {
      const cached = JSON.parse(localStorage.getItem(RATE_CACHE_KEY) ?? "null");
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        setRate(cached.rate);
        setRateUpdatedAt(new Date(cached.ts));
        return;
      }
    } catch {}

    fetchRate();
  }, []);

  async function fetchRate() {
    setRateLoading(true);
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      const json = await res.json();
      const etbPerUsd: number = json.rates?.ETB;
      if (etbPerUsd) {
        const now = Date.now();
        setRate(etbPerUsd);
        setRateUpdatedAt(new Date(now));
        localStorage.setItem(RATE_CACHE_KEY, JSON.stringify({ rate: etbPerUsd, ts: now }));
      }
    } catch {}
    setRateLoading(false);
  }

  function setCurrency(c: Currency) {
    setCurrencyState(c);
    localStorage.setItem(PREF_KEY, c);
  }

  function formatAmount(etb: number): string {
    if (currency === "USD" && rate) {
      const usd = etb / rate;
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(usd);
    }
    return `ETB ${etb.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rate, rateLoading, rateUpdatedAt, formatAmount }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
