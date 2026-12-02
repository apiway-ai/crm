"use client";

/** The client card's first section: name, fields and the responsible person. Edited in a pop-up. */
import { useRouter } from "next/navigation";
import { useState } from "react";

import { btnRow, card, StatusPill } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import type { ConfigField } from "@/lib/app-config";
import { dayText, initials, isTeam, personById, personName, type Contact, type Person } from "@/lib/contacts/model";
import { t } from "@/lib/contacts/t";

import { ContactDialog } from "./ContactDialog";

function Value({ field, value }: { field: ConfigField; value: string }) {
  const link = "text-app-foreground underline decoration-app-rule underline-offset-2 hover:decoration-app-foreground [overflow-wrap:anywhere]";
  if (field.type === "email") return <a className={link} href={`mailto:${value}`}>{value}</a>;
  if (field.type === "phone") return <a className={link} href={`tel:${value.replace(/[^\d+]/g, "")}`}>{value}</a>;
  if (field.type === "url") {
    const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    return <a className={link} href={href} target="_blank" rel="noopener noreferrer">{value}</a>;
  }
  if (field.type === "date") return <>{dayText(value)}</>;
  return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</span>;
}

export function ContactProfile({ contact, people }: { contact: Contact; people: Person[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const owner = personById(people, contact.responsible);
  const filled = appConfig.fields.filter((f) => contact.data[f.id]);

  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-pretty text-xl font-medium text-app-foreground [overflow-wrap:anywhere]">{contact.name}</h2>
          {contact.isExample ? (
            <span className="mt-1 inline-block">
              <StatusPill tone="neutral" size="compact">{t("Example")}</StatusPill>
            </span>
          ) : null}
        </div>
        <button type="button" className={btnRow} onClick={() => setOpen(true)}>
          {t("Edit")}
        </button>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 text-[13px] sm:grid-cols-[minmax(0,140px)_minmax(0,1fr)]">
        {filled.map((f) => (
          <div key={f.id} className="contents">
            <dt className="text-balance text-[12px] text-app-ink-muted sm:pt-px">{f.label}</dt>
            <dd className="-mt-2 text-app-foreground sm:mt-0">
              <Value field={f} value={contact.data[f.id]} />
            </dd>
          </div>
        ))}
        {isTeam ? (
          <div className="contents">
            <dt className="text-[12px] text-app-ink-muted sm:pt-px">{t("Responsible")}</dt>
            <dd className="-mt-2 flex items-center gap-2 text-app-foreground sm:mt-0">
              {owner ? (
                <>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-app-button text-[11px] font-medium">{initials(owner.email)}</span>
                  {personName(owner.email)}
                </>
              ) : (
                <span className="text-app-ink-soft">{t("Nobody")}</span>
              )}
            </dd>
          </div>
        ) : null}
      </dl>
      {filled.length === 0 && !isTeam ? (
        <p className="mt-3 text-[13px] text-app-ink-muted">{t("Nothing else is known yet — add details with Edit.")}</p>
      ) : null}
      <ContactDialog
        open={open}
        onClose={() => setOpen(false)}
        contact={contact}
        people={people}
        onDeleted={() => router.push("/contacts")}
      />
    </section>
  );
}
