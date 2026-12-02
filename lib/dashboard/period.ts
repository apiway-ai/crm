/** The dashboard's periods. Safe for the browser. Days are UTC days (the server has no reader zone). */
export type PeriodId = "today" | "7d" | "30d" | "month" | "all";

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
];

export const DEFAULT_PERIOD: PeriodId = "30d";

export function periodOf(value: string | undefined): PeriodId {
  return PERIODS.some((p) => p.id === value) ? (value as PeriodId) : DEFAULT_PERIOD;
}

/** Start of the period (null = all time). */
export function periodStart(id: PeriodId, now = new Date()): Date | null {
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (id === "today") return new Date(day);
  if (id === "7d") return new Date(day - 6 * 86_400_000);
  if (id === "30d") return new Date(day - 29 * 86_400_000);
  if (id === "month") return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return null;
}
