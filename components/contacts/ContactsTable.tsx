"use client";

/**
 * The client list: a real table (the look of Apiway Email Marketing → Contacts). Search and filters
 * live in the address (?q=, ?resp=, ?f_<field>=), so Back and a shared link keep them. Rows open the
 * client's card; a box pulled across the page selects rows, and one bar acts on the selection.
 */
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { panelTitle, search as searchClass, Select, StatusPill, tableWrap, th } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { dayText, filterFields, initials, isTeam, listColumns, personById, personName, whenText, type Contact, type Person } from "@/lib/contacts/model";
import { t } from "@/lib/contacts/t";

import { Checkbox } from "./Checkbox";
import { SelectionBar } from "./SelectionBar";
import { useMarqueeSelection } from "./use-marquee";
import { useReaderZone } from "./use-reader-zone";

// The name keeps a fixed share; the field columns split what is left; phones hide all but the first.
const COL_WIDTH = ["", "hidden sm:table-cell", "hidden xl:table-cell"];
const cellLink = "block truncate px-3 py-4 text-[12px] text-app-foreground";

export function ContactsTable({ rows, total, people }: { rows: Contact[]; total: number; people: Person[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [gone, setGone] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const zone = useReaderZone();
  const box = useMarqueeSelection({ containerRef, itemAttribute: "data-contact-id", selected, onChange: setSelected });

  const columns = listColumns();
  const filters = filterFields();
  const shown = useMemo(() => rows.filter((r) => !gone.has(r.id)), [rows, gone]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Typed search reaches the address a moment after the last key.
  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const timer = window.setTimeout(() => setParam("q", q.trim()), 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Rows that left the list (a filter, a delete) leave the selection too.
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(shown.map((r) => r.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
    setGone(new Set());
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const allChecked = shown.length > 0 && shown.every((r) => selected.has(r.id));
  const filtered = !!(params.get("q") || params.get("resp") || filters.some((f) => params.get(`f_${f.id}`)));

  return (
    <div ref={containerRef}>
      <section className={tableWrap + (pending ? " opacity-70" : "")}>
        <div className="flex flex-wrap items-center gap-2 px-5 pb-1 pt-4">
          <h2 className={panelTitle + " mr-auto whitespace-nowrap max-lg:hidden"}>
            {appConfig.clientNoun.many}
            <span className="ml-2 text-[13px] font-normal text-app-ink-muted">{total}</span>
          </h2>
          <div className="relative w-full sm:w-[220px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-app-ink-muted" aria-hidden="true" />
            <input type="search" className={searchClass + " max-sm:text-[16px]"} placeholder={t("Search")} aria-label={t("Search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {filters.map((f) => (
            <Select
              key={f.id}
              variant="pill"
              className="w-full sm:w-auto"
              ariaLabel={f.label}
              value={params.get(`f_${f.id}`) ?? ""}
              onChange={(v) => setParam(`f_${f.id}`, v)}
              options={[{ value: "", label: t("{field}: any", { field: f.label }) }, ...(f.options ?? []).map((o) => ({ value: o, label: o }))]}
            />
          ))}
          {isTeam ? (
            <Select
              variant="pill"
              className="w-full sm:w-auto"
              ariaLabel={t("Responsible")}
              value={params.get("resp") ?? ""}
              onChange={(v) => setParam("resp", v)}
              options={[{ value: "", label: t("Anyone responsible") }, ...people.map((p) => ({ value: p.id, label: personName(p.email) || p.email }))]}
            />
          ) : null}
        </div>
        <table className="mt-2 w-full table-fixed">
          <thead>
            <tr>
              <th className={th + " w-11 !pl-5 !pr-0"} data-keep-selection>
                <Checkbox ariaLabel={t("Select all")} checked={allChecked} onChange={(on) => setSelected(on ? new Set(shown.map((r) => r.id)) : new Set())} />
              </th>
              <th className={th + " !px-3 w-[50%] whitespace-nowrap sm:w-[28%]"}>{t("Name")}</th>
              {columns.map((c, i) => (
                <th key={c.id} className={th + " !px-3 text-balance " + COL_WIDTH[i]}>
                  {c.label}
                </th>
              ))}
              {isTeam ? <th className={th + " !px-3 hidden whitespace-nowrap md:table-cell md:w-[140px]"}>{t("Responsible")}</th> : null}
              <th className={th + " !px-3 !pr-5 hidden whitespace-nowrap lg:table-cell lg:w-[124px]"}>{t("Added")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const href = `/contacts/${c.id}`;
              const owner = personById(people, c.responsible);
              return (
                <tr key={c.id} data-contact-id={c.id} className={"border-t border-app-rule transition-colors hover:bg-app-hover/60 " + (selected.has(c.id) ? "bg-app-hover" : "")}>
                  <td className="w-11 py-4 pl-5 align-middle">
                    <Checkbox
                      ariaLabel={t("Select {name}", { name: c.name })}
                      checked={selected.has(c.id)}
                      onChange={(on) => {
                        const next = new Set(selected);
                        if (on) next.add(c.id);
                        else next.delete(c.id);
                        setSelected(next);
                      }}
                    />
                  </td>
                  <td className="p-0 align-middle">
                    <Link href={href} className={cellLink + " flex items-center gap-2 font-medium"}>
                      <span className="truncate">{c.name}</span>
                      {c.isExample ? <StatusPill tone="neutral" size="compact">{t("Example")}</StatusPill> : null}
                    </Link>
                  </td>
                  {columns.map((col, i) => (
                    <td key={col.id} className={"p-0 align-middle " + COL_WIDTH[i]}>
                      <Link href={href} className={cellLink + " text-app-ink-muted"} tabIndex={-1}>
                        {(col.type === "date" && c.data[col.id] ? dayText(c.data[col.id]) : c.data[col.id]) || "—"}
                      </Link>
                    </td>
                  ))}
                  {isTeam ? (
                    <td className="hidden p-0 align-middle md:table-cell">
                      <Link href={href} className={cellLink + " flex items-center gap-2"} tabIndex={-1}>
                        {owner ? (
                          <>
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-app-button text-[11px] font-medium">{initials(owner.email)}</span>
                            <span className="truncate">{personName(owner.email)}</span>
                          </>
                        ) : (
                          <span className="text-app-ink-soft">—</span>
                        )}
                      </Link>
                    </td>
                  ) : null}
                  <td className="hidden p-0 align-middle lg:table-cell">
                    <Link href={href} className={cellLink + " pr-5 text-app-ink-muted"} tabIndex={-1}>
                      {whenText(c.createdAt, zone)}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 ? (
          <p className="border-t border-app-rule px-5 py-8 text-center text-[13px] text-app-ink-muted">
            {filtered ? t("Nobody matches this search.") : t("No {clients} yet. Add the first one with the button at the top.", { clients: appConfig.clientNoun.many.toLowerCase() })}
          </p>
        ) : null}
      </section>
      {total > rows.length ? <p className="mt-3 px-1 text-[12px] text-app-ink-muted">{t("Showing the newest {shown} of {total}. Search to find the rest.", { shown: rows.length, total })}</p> : null}
      {box ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 rounded-[4px] border border-app-foreground/40 bg-app-foreground/5"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      ) : null}
      <SelectionBar
        ids={[...selected]}
        people={people}
        onClear={() => setSelected(new Set())}
        onDeleted={(ids) => {
          setGone(new Set(ids));
          setSelected(new Set());
        }}
      />
    </div>
  );
}
