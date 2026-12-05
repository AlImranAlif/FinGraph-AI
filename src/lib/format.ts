import type { RiskLevel } from "@/types/domain";
import { getPreferenceSnapshot } from "@/lib/preference-snapshot";

const riskLabels: Record<RiskLevel, string> = { Low: "Low", Medium: "Medium", High: "High", Critical: "Critical" };
const DEMO_BDT_PER_USD = 120;

export function formatBDT(amount: number): string {
  const bdt = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount / DEMO_BDT_PER_USD);
  const mode = getPreferenceSnapshot().currency;
  if (mode === "USD") return `${usd} USD demo*`;
  if (mode === "BDT and USD") return `${bdt} / ${usd}*`;
  return bdt;
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat("en-BD", options).format(value);
}

export function formatDateTime(value: string | Date, options: Intl.DateTimeFormatOptions = {}): string {
  const date = parseLocalDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  if (options.dateStyle || options.timeStyle) return new Intl.DateTimeFormat("en-BD", options).format(date);
  return formatUserDate(date, true);
}

export function formatUserDate(value: string | Date, includeTime = false): string {
  const date = parseLocalDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const style = getPreferenceSnapshot().dateFormat;
  const dateText = style === "DD/MM/YYYY" ? `${day}/${month}/${year}` : style === "MM/DD/YYYY" ? `${month}/${day}/${year}` : `${year}-${month}-${day}`;
  if (!includeTime) return dateText;
  return `${dateText} ${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(date)}`;
}

function parseLocalDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value);
  if (!match) return new Date(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4] ?? 0), Number(match[5] ?? 0), Number(match[6] ?? 0));
}

export function formatRiskLabel(risk: RiskLevel): string { return riskLabels[risk]; }
