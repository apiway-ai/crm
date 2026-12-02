"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { btnCard, card, panelTitle, StatusPill } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { money } from "@/lib/i18n";
import type { Person } from "@/lib/contacts/model";
import { boardColumns, columnOf, type Deal } from "@/lib/deals/model";
import { t } from "@/lib/deals/t";

import { DealDialog, type ContactOption } from "./DealDialog";

export function ContactDealsList({ contactId, deals, contacts, people }: { contactId: string; deals: Deal[]; contacts: ContactOption[]; people: Person[] }) {
  const [editing, setEditing] = useState<Deal | null>(null);
  const [adding, setAdding] = useState(false);
  const columns = boardColumns();
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={panelTitle}>{appConfig.dealNoun.many}</h2>
        <button type="button" className={btnCard} onClick={() => setAdding(true)}>
          <Plus size={14} strokeWidth={2} aria-hidden="true" />
          {t("Add")}
        </button>
      </div>
      {deals.length === 0 ? (
        <p className="mt-3 text-[13px] text-app-ink-muted">{t("None yet.")}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {deals.map((d) => {
            const col = columns.find((c) => c.id === columnOf(d.stage));
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setEditing(d)}
                  className="flex min-h-[41px] w-full items-center gap-3 rounded-[12px] border border-app-edge px-3 py-2 text-left transition-colors hover:bg-app-hover"
                >
                  <span className="min-w-0 flex-1 truncate text-[13px] text-app-foreground">{d.title}</span>
                  <span className="shrink-0 text-[12px] tabular-nums text-app-ink-muted" suppressHydrationWarning>
                    {money(d.amount)}
                  </span>
                  {col ? (
                    <StatusPill tone={col.tone} size="row">
                      {col.name}
                    </StatusPill>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <DealDialog open={!!editing} onClose={() => setEditing(null)} deal={editing} contacts={contacts} people={people} />
      <DealDialog open={adding} onClose={() => setAdding(false)} deal={null} contacts={contacts} people={people} preset={{ contactId }} />
    </section>
  );
}
