export function formatCurrency(amount: number | string, symbol: string = "₹"): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || !isFinite(num) || num <= 0) return "Price on Request";
  return `${symbol} ${num.toLocaleString("en-IN")}`;
}

export function formatDeduplicatedAddress(parts: Array<string | undefined | null>): string {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of parts) {
    const val = (raw || "").trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(val);
    }
  }
  return cleaned.join(", ");
}

export function fmtDate(isoDate?: string | Date): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function fmtTime(isoDate?: string | Date): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysAgo(isoDate?: string | Date): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "1 Day Ago";
  if (diff < 30) return `${diff} Days Ago`;
  if (diff < 365) return `${Math.floor(diff / 30)} Months Ago`;
  return `${Math.floor(diff / 365)} Years Ago`;
}

export {
  COUNTRY_CODES,
  PHONE_LENGTH_BY_CODE,
  type CountryCodeOption,
} from "@/utils/phone";
