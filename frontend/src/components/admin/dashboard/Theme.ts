export const ACCENT = {
  orange: {
    bar: "bg-orange-500",
    pill: "bg-orange-50 text-orange-700 border-orange-200",
    stroke: "#F97316",
    fill: "#F97316",
    border: "border-orange-200",
  },
  blue: {
    bar: "bg-blue-500",
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    stroke: "#3B82F6",
    fill: "#3B82F6",
    border: "border-blue-200",
  },
  red: {
    bar: "bg-red-500",
    pill: "bg-red-50 text-red-700 border-red-200",
    stroke: "#EF4444",
    fill: "#EF4444",
    border: "border-red-200",
  },
  stone: {
    bar: "bg-stone-500",
    pill: "bg-stone-100 text-stone-700 border-stone-200",
    stroke: "#78716C",
    fill: "#78716C",
    border: "border-stone-200",
  },
} as const;

export type AccentKey = keyof typeof ACCENT;
export const CARD_BASE = "bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden";
