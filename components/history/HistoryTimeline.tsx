"use client";

/**
 * The client's history as a timeline (the look of Apiway's room timeline): a day marker on the
 * rail, then each event — its time, a bold line saying what happened, the detail in grey.
 * A note composer sits on top; a note opens in a pop-up to be edited or deleted.
 */
import { ArrowRight, CircleX, FileInput, ListChecks, Mail, StickyNote, Trophy, UserPlus } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";

import { btnCard, card, panelTitle, StatusPill, textarea, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { useReaderZone } from "@/components/contacts/use-reader-zone";
import { personName } from "@/lib/contacts/model";
import { addNote } from "@/lib/history/actions";
import { KIND_LABEL, type HistoryItem, type HistoryKind } from "@/lib/history/model";
import { t } from "@/lib/history/t";

import { NoteDialog } from "./NoteDialog";

const ICON: Record<HistoryKind, ReactNode> = {
  created: <UserPlus size={14} />,
  stage: <ArrowRight size={14} />,
  won: <Trophy size={14} />,
  lost: <CircleX size={14} />,
  note: <StickyNote size={14} />,
  form: <FileInput size={14} />,
  task: <ListChecks size={14} />,
  mail: <Mail size={14} />,
};

function dayKey(iso: string, zone: string | undefined) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function HistoryTimeline({ contactId, items, mailLine, nowIso }: { contactId: string; items: HistoryItem[]; mailLine: string | null; nowIso: string }) {
  const zone = useReaderZone();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<HistoryItem | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const locale = appConfig.locale || "en";

  const days: { key: string; label: string; items: HistoryItem[] }[] = [];
  const today = dayKey(nowIso, zone);
  for (const item of items.filter((i) => i.at && !Number.isNaN(new Date(i.at).getTime()))) {
    const key = dayKey(item.at, zone);
    let day = days.at(-1);
    if (!day || day.key !== key) {
      const label = key === today ? t("Today") : new Intl.DateTimeFormat(locale, { timeZone: zone, day: "numeric", month: "short", year: key.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" }).format(new Date(item.at));
      day = { key, label, items: [] };
      days.push(day);
    }
    day.items.push(item);
  }

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    startTransition(async () => {
      try {
        await addNote(contactId, text);
        setDraft("");
        toast(t("Note added"));
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  return (
    <section className={card + " lg:col-span-2"}>
      <h2 className={panelTitle}>{t("History")}</h2>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          className={textarea + " min-h-[44px] max-sm:text-[16px] sm:flex-1"}
          rows={2}
          placeholder={t("Write a note…")}
          aria-label={t("Write a note…")}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
        />
        <button type="submit" className={btnCard + " self-end"} disabled={pending || !draft.trim()}>
          {t("Add note")}
        </button>
      </form>
      {mailLine ? <p className="mt-3 text-[12px] text-app-ink-soft">{mailLine}</p> : null}
      {days.length === 0 ? (
        <p className="mt-4 text-[13px] text-app-ink-muted">{t("Nothing has happened yet.")}</p>
      ) : (
        <ol className="relative mt-5 before:absolute before:bottom-2 before:left-[15px] before:top-3 before:w-px before:bg-app-edge">
          {days.map((day) => (
            <li key={day.key} className="pb-5 last:pb-0">
              <div className="relative z-10 mb-3 flex w-fit items-center gap-2 rounded-full bg-app-plane px-3 py-1">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-app-foreground" />
                <span className="whitespace-nowrap text-[11px] font-medium tabular-nums text-app-ink-muted" suppressHydrationWarning>
                  {day.label}
                </span>
              </div>
              <ul className="space-y-4">
                {day.items.map((item) => (
                  <Entry key={item.key} item={item} zone={zone} locale={locale} onOpen={item.noteId ? () => setEditing(item) : undefined} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      <NoteDialog item={editing} onClose={() => setEditing(null)} />
    </section>
  );
}

function Entry({ item, zone, locale, onOpen }: { item: HistoryItem; zone: string | undefined; locale: string; onOpen?: () => void }) {
  const time = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(item.at));
  const who = item.kind === "mail" ? item.author : personName(item.author);
  const body = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] tabular-nums text-app-ink-soft" suppressHydrationWarning>
        {time}
        {who ? <span className="font-medium normal-case tracking-normal"> · {who}</span> : null}
      </p>
      <p className="mt-0.5 flex items-center gap-2 text-[13px] font-semibold text-app-foreground">
        {t(KIND_LABEL[item.kind])}
        {item.isExample ? <StatusPill tone="neutral" size="compact">{t("Example")}</StatusPill> : null}
      </p>
      {item.text ? <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-5 text-app-ink-muted [overflow-wrap:anywhere]">{item.text}</p> : null}
    </>
  );
  return (
    <li className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-3">
      <span aria-hidden="true" className="z-10 flex h-8 w-8 items-center justify-center rounded-full border border-app-edge bg-white text-app-foreground">
        {ICON[item.kind]}
      </span>
      <div className="min-w-0 pt-0.5">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="block w-full rounded-[12px] text-left transition-colors hover:bg-app-hover">
            {body}
          </button>
        ) : (
          body
        )}
        {item.url ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block whitespace-nowrap text-[12px] text-app-foreground underline decoration-app-rule underline-offset-2 hover:decoration-app-foreground">
            {t("Open in Mail")}
          </a>
        ) : null}
      </div>
    </li>
  );
}
