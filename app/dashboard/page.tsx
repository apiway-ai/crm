import { card, pageTitle, panelTitle } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { BarRows, GrowthChart } from "@/components/dashboard/Charts";
import { PeriodPicker } from "@/components/dashboard/PeriodPicker";
import { Shell } from "@/components/Shell";
import { periodOf } from "@/lib/dashboard/period";
import { loadStats } from "@/lib/dashboard/stats";
import { t } from "@/lib/dashboard/t";
import { money } from "@/lib/i18n";

/** How the business is doing over a period: tiles, the funnel, new clients over time, sources. */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const period = periodOf((await searchParams).p);
  const s = await loadStats(period);
  const avg = s.won ? s.revenue / s.won : 0;
  const closed = s.won + s.lost;
  const tiles = [
    { label: t("New {clients}", { clients: appConfig.clientNoun.many.toLowerCase() }), value: String(s.newClients) },
    { label: t("New {deals}", { deals: appConfig.dealNoun.many.toLowerCase() }), value: String(s.dealsCreated) },
    { label: t("Won"), value: String(s.won) },
    { label: t("Revenue"), value: money(s.revenue) },
    { label: t("Average check"), value: s.won ? money(avg) : "—" },
    { label: t("Conversion"), value: closed ? `${Math.round((s.won / closed) * 100)}%` : "—", hint: closed ? t("{won} won of {closed} closed", { won: s.won, closed }) : undefined },
  ];
  const stageRows = [...appConfig.stages.map((st) => ({ id: st.id, name: st.name })), { id: "won", name: t("Won") }, { id: "lost", name: t("Lost") }];
  const byStage = new Map(s.funnel.map((f) => [f.stage, f]));
  const known = new Set(stageRows.map((r) => r.id));
  // A stage the brief no longer has counts in the first one, like on the board.
  const orphan = s.funnel.filter((f) => !known.has(f.stage)).reduce((a, f) => ({ count: a.count + f.count, sum: a.sum + f.sum }), { count: 0, sum: 0 });
  const funnel = stageRows.map((r, i) => {
    const f = byStage.get(r.id);
    const count = (f?.count ?? 0) + (i === 0 ? orphan.count : 0);
    const sum = (f?.sum ?? 0) + (i === 0 ? orphan.sum : 0);
    return { key: r.id, label: r.name, count, note: money(sum) };
  });
  const source = appConfig.fields.find((f) => f.id === "source");

  return (
    <Shell active="dashboard" action={<PeriodPicker value={period} />}>
      <h1 className={pageTitle + " mb-3"}>{t("Dashboard")}</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((tile) => (
          <section key={tile.label} className={card + " !px-4"}>
            <h2 className="text-[12px] leading-4 text-app-ink-muted">{tile.label}</h2>
            <p className="mt-2 text-[22px] font-medium tabular-nums leading-7 text-app-foreground">{tile.value}</p>
            {tile.hint ? <p className="mt-0.5 text-[11px] text-app-ink-soft">{tile.hint}</p> : null}
          </section>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className={panelTitle}>{t("Funnel")}</h2>
          <p className="mb-4 mt-1 text-pretty text-[12px] text-app-ink-muted">{t("{deals} created in this period, by where they are now", { deals: appConfig.dealNoun.many })}</p>
          <BarRows rows={funnel} />
        </section>
        <section className={card}>
          <h2 className={panelTitle}>{t("New {clients}", { clients: appConfig.clientNoun.many.toLowerCase() })}</h2>
          <p className="mb-4 mt-1 text-pretty text-[12px] text-app-ink-muted">{s.newClients ? t("{count} in this period", { count: s.newClients }) : t("None in this period yet.")}</p>
          <GrowthChart buckets={s.growth.buckets} unit={s.growth.unit} />
        </section>
        {s.sources && source ? (
          <section className={card}>
            <h2 className={panelTitle}>{source.label}</h2>
            <p className="mb-4 mt-1 text-pretty text-[12px] text-app-ink-muted">{t("New {clients} in this period", { clients: appConfig.clientNoun.many.toLowerCase() })}</p>
            {s.sources.length ? (
              <BarRows rows={s.sources.map((r) => ({ key: r.value ?? "", label: r.value ?? t("Not set"), count: r.count }))} />
            ) : (
              <p className="text-[13px] text-app-ink-muted">{t("None in this period yet.")}</p>
            )}
          </section>
        ) : null}
      </div>
    </Shell>
  );
}
