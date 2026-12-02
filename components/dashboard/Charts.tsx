/** Bars drawn with plain boxes — no chart library. Server-rendered; a bar's title says its number. */
import { appConfig } from "@/app.config";
import type { Bucket } from "@/lib/dashboard/stats";

function bucketLabel(b: Bucket, unit: "hour" | "day" | "month"): string {
  const opts: Intl.DateTimeFormatOptions =
    unit === "hour" ? { hour: "2-digit", minute: "2-digit", timeZone: "UTC" } : unit === "day" ? { day: "numeric", month: "short", timeZone: "UTC" } : { month: "short", year: "2-digit", timeZone: "UTC" };
  return new Intl.DateTimeFormat(appConfig.locale || "en", opts).format(new Date(b.at));
}

/** New clients per hour / day / month (the look of Apiway's AudienceGrowthChart). */
export function GrowthChart({ buckets, unit }: { buckets: Bucket[]; unit: "hour" | "day" | "month" }) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  const ticks = new Set([0, Math.floor((buckets.length - 1) / 2), buckets.length - 1]);
  return (
    <div className="flex h-48 items-stretch justify-center gap-[3px]">
      {buckets.map((b, i) => (
        <div key={b.key} className="flex min-w-0 max-w-10 flex-1 flex-col">
          <div title={`${bucketLabel(b, unit)}: ${b.count}`} className="group flex flex-1 items-end rounded-[4px] transition-colors hover:bg-app-hover">
            <div className="w-full rounded-t-[4px] bg-app-foreground transition-opacity group-hover:opacity-80" style={{ height: b.count ? `${Math.max(4, (b.count / max) * 100)}%` : 0 }} />
          </div>
          {/* The last label leans left, the middle one sits centred, so none leaves the card. */}
          <span className={"mt-2 flex h-4 whitespace-nowrap text-[11px] text-app-ink-soft " + (i === buckets.length - 1 && i > 0 ? "justify-end" : i > 0 ? "justify-center" : "")}>
            {ticks.has(i) ? bucketLabel(b, unit) : ""}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A labelled horizontal bar per row: the funnel, the sources. */
export function BarRows({ rows }: { rows: { key: string; label: string; count: number; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[12px]">
            <span className="truncate text-app-foreground">{r.label}</span>
            <span className="shrink-0 tabular-nums text-app-ink-muted">
              {r.count}
              {r.note ? ` · ${r.note}` : ""}
            </span>
          </div>
          <div className="h-2 rounded-full bg-app-plane">
            <div className="h-2 rounded-full bg-app-foreground" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
