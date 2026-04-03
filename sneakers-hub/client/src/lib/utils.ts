import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmt(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
}

export function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function profitPct(buy: number, sell: number) {
  return Math.round(((sell - buy) / buy) * 100);
}

export const CONDITIONS = [
  { value: "neuf",          label: "Neuf (DS)" },
  { value: "vnds",          label: "VNDS" },
  { value: "tres_bon",      label: "Très bon état" },
  { value: "bon",           label: "Bon état" },
  { value: "moyen",         label: "État moyen" },
];

export const CONDITION_LABEL: Record<string, string> = Object.fromEntries(CONDITIONS.map(c => [c.value, c.label]));

export const PLATFORMS = ["StockX","GOAT","Vinted","eBay","Leboncoin","Wethenew","Instagram","Autre"];

export const BRANDS = ["Jordan","Nike","Adidas","New Balance","Puma","Reebok","Asics","Vans","Converse","Salomon","On Running","Hoka","Autre"];

// EU → US size conversion (men's approximation)
export function euToUs(eu: number): number {
  return Math.round((eu - 33) * 2) / 2;
}
export function usToEu(us: number): number {
  return Math.round((us + 33) * 2) / 2;
}
