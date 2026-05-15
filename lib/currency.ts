const formatter = new Intl.NumberFormat("en-ET", {
  style: "currency",
  currency: "ETB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number): string {
  return formatter.format(amount);
}

export function formatCurrencyCompact(amount: number): string {
  if (amount >= 1000) {
    return `ETB ${(amount / 1000).toFixed(1)}k`;
  }
  return formatter.format(amount);
}
