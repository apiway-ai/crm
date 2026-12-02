/** Everything the dashboard shows, read in one go. Server only. */
import { appConfig } from "@/app.config";
import { one, query } from "@/lib/db";

import { periodStart, type PeriodId } from "./period";

export type Bucket = { key: string; at: string; count: number };

export type Stats = {
  newClients: number;
  dealsCreated: number;
  won: number;
  lost: number;
  revenue: number;
  funnel: { stage: string; count: number; sum: number }[];
  growth: { unit: "hour" | "day" | "month"; buckets: Bucket[] };
  sources: { value: string | null; count: number }[] | null;
};

function bucketKey(d: Date, unit: "hour" | "day" | "month"): string {
  const iso = d.toISOString();
  return unit === "hour" ? iso.slice(0, 13) : unit === "day" ? iso.slice(0, 10) : iso.slice(0, 7);
}

function step(d: Date, unit: "hour" | "day" | "month"): Date {
  const n = new Date(d);
  if (unit === "hour") n.setUTCHours(n.getUTCHours() + 1);
  else if (unit === "day") n.setUTCDate(n.getUTCDate() + 1);
  else n.setUTCMonth(n.getUTCMonth() + 1);
  return n;
}

export async function loadStats(period: PeriodId, now = new Date()): Promise<Stats> {
  let start = periodStart(period, now);
  const since = start?.toISOString() ?? null;

  const [clients, deals, funnel] = await Promise.all([
    one<{ n: number }>("select count(*)::int as n from contacts where $1::timestamptz is null or created_at >= $1::timestamptz", [since]),
    one<{ created: number; won: number; lost: number; revenue: number }>(
      `select count(*) filter (where $1::timestamptz is null or created_at >= $1::timestamptz)::int as created,
              count(*) filter (where stage = 'won' and ($1::timestamptz is null or won_at >= $1::timestamptz))::int as won,
              count(*) filter (where stage = 'lost' and ($1::timestamptz is null or lost_at >= $1::timestamptz))::int as lost,
              coalesce(sum(amount) filter (where stage = 'won' and ($1::timestamptz is null or won_at >= $1::timestamptz)), 0)::float8 as revenue
         from deals`,
      [since],
    ),
    query<{ stage: string; n: number; s: number }>(
      "select stage, count(*)::int as n, coalesce(sum(amount), 0)::float8 as s from deals where $1::timestamptz is null or created_at >= $1::timestamptz group by stage",
      [since],
    ),
  ]);

  // New clients over time: hours for today, days for up to two months, months beyond that.
  let unit: "hour" | "day" | "month" = period === "today" ? "hour" : "day";
  if (!start) {
    const first = await one<{ at: unknown }>("select min(created_at) as at from contacts");
    const earliest = first?.at ? new Date(first.at as Date) : now;
    const day = Date.UTC(earliest.getUTCFullYear(), earliest.getUTCMonth(), earliest.getUTCDate());
    if (now.getTime() - day <= 62 * 86_400_000) start = new Date(day);
    else {
      unit = "month";
      const floor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 23, 1));
      const from = earliest > floor ? earliest : floor;
      start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
    }
  }
  const rows = await query<{ k: string; n: number }>(
    `select to_char(date_trunc($2, created_at at time zone 'UTC'), 'YYYY-MM-DD"T"HH24') as k, count(*)::int as n
       from contacts where created_at >= $1::timestamptz group by 1`,
    [start.toISOString(), unit],
  );
  const counts = new Map(rows.map((r) => [unit === "hour" ? r.k.slice(0, 13) : unit === "day" ? r.k.slice(0, 10) : r.k.slice(0, 7), r.n]));
  const buckets: Bucket[] = [];
  for (let d = new Date(start); d <= now && buckets.length < 400; d = step(d, unit)) {
    const key = bucketKey(d, unit);
    buckets.push({ key, at: d.toISOString(), count: counts.get(key) ?? 0 });
  }

  // Where clients came from — only when the brief has a "source" select field.
  const source = appConfig.fields.find((f) => f.id === "source" && f.type === "select");
  const sources = source
    ? (
        await query<{ v: string | null; n: number }>(
          "select nullif(data->>$2, '') as v, count(*)::int as n from contacts where $1::timestamptz is null or created_at >= $1::timestamptz group by 1 order by 2 desc limit 12",
          [since, source.id],
        )
      ).map((r) => ({ value: r.v, count: r.n }))
    : null;

  return {
    newClients: clients?.n ?? 0,
    dealsCreated: deals?.created ?? 0,
    won: deals?.won ?? 0,
    lost: deals?.lost ?? 0,
    revenue: Number(deals?.revenue ?? 0),
    funnel: funnel.map((f) => ({ stage: f.stage, count: f.n, sum: Number(f.s) })),
    growth: { unit, buckets },
    sources,
  };
}
