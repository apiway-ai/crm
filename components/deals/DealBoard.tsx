"use client";

/**
 * The pipeline board: a column per stage + Won + Lost, each with its count and the sum of its
 * amounts. Cards are dragged inside and between columns (the drop side decides before/after);
 * the board moves at once and the server catches up. A drop on "Lost" asks for the reason.
 * On a phone: ONE stage at a time — stage chips with counts on top, that stage's cards below, and
 * "Move to…" on a card instead of dragging (never a board scrolling sideways).
 */
import { useEffect, useMemo, useState } from "react";

import { cardBare, StatusPill, useToast } from "@/apiway-kit/design-system";
import { money } from "@/lib/i18n";
import { initials, personById, personName, type Person } from "@/lib/contacts/model";
import { moveDeal } from "@/lib/deals/actions";
import { boardColumns, byPosition, columnOf, LOST, moveIdNextTo, positionBetween, type Deal } from "@/lib/deals/model";
import { t } from "@/lib/deals/t";

import { DealDialog, type ContactOption } from "./DealDialog";
import { LostReasonDialog } from "./LostReasonField";

type Target = { column: string; id: string | null; after: boolean };

export function DealBoard({ deals, contacts, people }: { deals: Deal[]; contacts: ContactOption[]; people: Person[] }) {
  const [items, setItems] = useState(deals);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [asking, setAsking] = useState<{ id: string; position: number } | null>(null);
  const [editing, setEditing] = useState<Deal | null>(null);
  const toast = useToast();
  const columns = useMemo(() => boardColumns(), []);

  useEffect(() => setItems(deals), [deals]);

  const byColumn = useMemo(() => {
    const map = new Map<string, Deal[]>(columns.map((c) => [c.id, []]));
    for (const d of items) map.get(columnOf(d.stage))?.push(d);
    for (const list of map.values()) list.sort(byPosition);
    return map;
  }, [items, columns]);

  const apply = async (id: string, stage: string, position: number, reason?: string) => {
    const before = items;
    setItems((all) => all.map((d) => (d.id === id ? { ...d, stage, position, lostReason: stage === LOST ? (reason ?? d.lostReason) : null } : d)));
    try {
      await moveDeal(id, stage, position, reason);
    } catch {
      setItems(before);
      toast(t("Something went wrong — try again."), "error");
    }
  };

  const drop = (column: string) => {
    const id = dragId;
    const at = target;
    setDragId(null);
    setTarget(null);
    if (!id || !at || at.column !== column) return;
    const dragged = items.find((d) => d.id === id);
    if (!dragged) return;
    const list = byColumn.get(column) ?? [];
    const ids = list.map((d) => d.id);
    const order = at.id ? moveIdNextTo(ids, id, at.id, at.after) : [...ids.filter((x) => x !== id), id];
    const i = order.indexOf(id);
    const pos = (x: string | undefined) => (x ? list.find((d) => d.id === x)?.position : undefined);
    const sameColumn = columnOf(dragged.stage) === column;
    if (sameColumn && order.join() === ids.join()) return;
    const position = positionBetween(pos(order[i - 1]), pos(order[i + 1]));
    if (column === LOST && !sameColumn) setAsking({ id, position });
    else void apply(id, column, position);
  };

  const moveTo = (id: string, column: string) => {
    const dragged = items.find((d) => d.id === id);
    if (!dragged || columnOf(dragged.stage) === column) return;
    const list = byColumn.get(column) ?? [];
    const position = positionBetween(list.at(-1)?.position, undefined);
    if (column === LOST) setAsking({ id, position });
    else void apply(id, column, position);
  };

  return (
    <>
      <PhoneBoard columns={columns} byColumn={byColumn} people={people} onOpen={setEditing} onMove={moveTo} />
      <div className="hidden gap-3 overflow-x-auto pb-6 [scrollbar-width:thin] sm:flex">
        {columns.map((col) => {
          const list = byColumn.get(col.id) ?? [];
          const sum = list.reduce((s, d) => s + d.amount, 0);
          const hot = target?.column === col.id;
          return (
            <section key={col.id} className="flex w-[272px] shrink-0 flex-col" aria-label={col.name}>
              <header className="mb-2 px-2">
                <div className="flex items-center justify-between gap-2">
                  {col.tone === "neutral" ? (
                    <h2 className="truncate text-[13px] font-medium text-app-foreground">{col.name}</h2>
                  ) : (
                    <h2>
                      <StatusPill tone={col.tone}>{col.name}</StatusPill>
                    </h2>
                  )}
                  <span className="text-[12px] tabular-nums text-app-ink-muted">{list.length}</span>
                </div>
                <p className="mt-0.5 text-[12px] tabular-nums text-app-ink-muted" suppressHydrationWarning>
                  {money(sum)}
                </p>
              </header>
              <div
                onDragOver={(e) => {
                  if (!dragId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  const card = (e.target as Element).closest<HTMLElement>("[data-deal-id]");
                  const cardId = card?.dataset.dealId ?? null;
                  if (card && cardId && cardId !== dragId) {
                    const r = card.getBoundingClientRect();
                    const after = e.clientY > r.top + r.height / 2;
                    if (target?.column !== col.id || target.id !== cardId || target.after !== after) setTarget({ column: col.id, id: cardId, after });
                  } else if (!card && (target?.column !== col.id || target.id !== null)) {
                    setTarget({ column: col.id, id: null, after: true });
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null) && target?.column === col.id) setTarget(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(col.id);
                }}
                className={"flex min-h-[140px] flex-1 flex-col gap-2 rounded-[20px] p-1.5 transition-colors duration-[var(--duration-quick)] " + (hot ? "bg-app-edge" : "bg-app-edge/40")}
              >
                {list.map((d) => (
                  <div key={d.id} className="contents">
                    {hot && target?.id === d.id && !target.after ? <DropLine /> : null}
                    <DealCard
                      deal={d}
                      people={people}
                      dragging={dragId === d.id}
                      onOpen={() => setEditing(d)}
                      onDragStart={() => setDragId(d.id)}
                      onDragEnd={() => {
                        setDragId(null);
                        setTarget(null);
                      }}
                    />
                    {hot && target?.id === d.id && target.after ? <DropLine /> : null}
                  </div>
                ))}
                {hot && target?.id === null ? <DropLine /> : null}
                {list.length === 0 && !hot ? <p className="px-2 py-3 text-center text-[12px] text-app-ink-soft">{t("Drag a card here")}</p> : null}
              </div>
            </section>
          );
        })}
      </div>
      <LostReasonDialog
        open={!!asking}
        title={items.find((d) => d.id === asking?.id)?.title ?? ""}
        onCancel={() => setAsking(null)}
        onConfirm={(reason) => {
          if (asking) void apply(asking.id, LOST, asking.position, reason);
          setAsking(null);
        }}
      />
      <DealDialog open={!!editing} onClose={() => setEditing(null)} deal={editing} contacts={contacts} people={people} />
    </>
  );
}

/** The phone: one stage at a time (docs: apiway-kit/rules/design.md#phone). */
function PhoneBoard({
  columns,
  byColumn,
  people,
  onOpen,
  onMove,
}: {
  columns: ReturnType<typeof boardColumns>;
  byColumn: Map<string, Deal[]>;
  people: Person[];
  onOpen: (d: Deal) => void;
  onMove: (id: string, column: string) => void;
}) {
  const [stage, setStage] = useState(columns[0]?.id ?? "");
  const list = byColumn.get(stage) ?? [];
  const sum = list.reduce((s, d) => s + d.amount, 0);
  return (
    <div className="sm:hidden">
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {columns.map((col) => (
          <button
            key={col.id}
            type="button"
            role="tab"
            aria-selected={stage === col.id}
            onClick={() => setStage(col.id)}
            className={
              "flex h-10 items-center gap-1.5 rounded-app-pill px-3.5 text-[13px] " +
              (stage === col.id ? "bg-app-foreground text-app-bg" : "bg-white text-app-foreground")
            }
          >
            <span className="max-w-[140px] truncate">{col.name}</span>
            <span className={"tabular-nums " + (stage === col.id ? "text-app-bg/70" : "text-app-ink-muted")}>{byColumn.get(col.id)?.length ?? 0}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 px-1 text-[12px] tabular-nums text-app-ink-muted" suppressHydrationWarning>
        {money(sum)}
      </p>
      <div className="mt-2 flex flex-col gap-2 pb-6">
        {list.map((d) => (
          <div key={d.id} className="relative">
            <DealCard deal={d} people={people} dragging={false} onOpen={() => onOpen(d)} onDragStart={() => {}} onDragEnd={() => {}} />
            <label className="absolute right-3 top-2.5">
              <span className="sr-only">{t("Move to…")}</span>
              <select
                className="h-8 max-w-[120px] rounded-app-pill border border-app-edge bg-white px-2 text-[12px] text-app-ink-muted"
                value=""
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  if (e.target.value) onMove(d.id, e.target.value);
                }}
              >
                <option value="">{t("Move to…")}</option>
                {columns
                  .filter((c) => c.id !== stage)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        ))}
        {list.length === 0 ? <p className="rounded-[20px] bg-app-edge/40 px-3 py-6 text-center text-[13px] text-app-ink-soft">{t("No deals at this stage")}</p> : null}
      </div>
    </div>
  );
}

function DropLine() {
  return <div aria-hidden="true" className="mx-2 h-0.5 shrink-0 rounded-full bg-app-foreground" />;
}

function DealCard({
  deal,
  people,
  dragging,
  onOpen,
  onDragStart,
  onDragEnd,
}: {
  deal: Deal;
  people: Person[];
  dragging: boolean;
  onOpen: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const owner = personById(people, deal.responsible);
  return (
    <article
      data-deal-id={deal.id}
      draggable
      role="button"
      tabIndex={0}
      aria-label={deal.title}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", deal.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={
        cardBare +
        " cursor-grab select-none px-3.5 py-3 outline-none transition-[opacity,box-shadow] duration-[var(--duration-quick)] hover:shadow-app-menu focus-visible:ring-2 focus-visible:ring-app-foreground/25 active:cursor-grabbing " +
        (dragging ? "opacity-40" : "")
      }
    >
      <p className="text-pretty text-[13px] font-medium leading-[18px] text-app-foreground [overflow-wrap:anywhere]">{deal.title}</p>
      {deal.contactName && deal.contactName !== deal.title ? <p className="mt-0.5 truncate text-[12px] text-app-ink-muted">{deal.contactName}</p> : null}
      {deal.stage === LOST && deal.lostReason ? <p className="mt-1 text-[11px] leading-4 text-app-ink-soft">{deal.lostReason}</p> : null}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[12px] tabular-nums text-app-foreground" suppressHydrationWarning>
          {money(deal.amount)}
        </span>
        <span className="flex items-center gap-1.5">
          {deal.isExample ? (
            <StatusPill tone="neutral" size="compact">
              {t("Example")}
            </StatusPill>
          ) : null}
          {owner ? (
            <span title={personName(owner.email)} className="flex h-6 w-6 items-center justify-center rounded-full bg-app-button text-[11px] font-medium text-app-foreground">
              {initials(owner.email)}
            </span>
          ) : null}
        </span>
      </div>
    </article>
  );
}
