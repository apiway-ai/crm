"use client";

/** The person's forms as cards: each shows its public link and the code to embed it, with Copy. */
import { Copy, ExternalLink, Plus } from "lucide-react";
import { useEffect, useState, type DragEvent } from "react";

import { btn, btnRow, card, cardGrid, input, label, panelTitle, StatusPill, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { moveIdNextTo } from "@/lib/deals/model";
import { reorderForms } from "@/lib/site-forms/actions";
import { embedCode, formFields, publicPath, type SiteForm } from "@/lib/site-forms/model";
import { t } from "@/lib/site-forms/t";

import { Portal } from "@/components/contacts/Portal";

import { FormDialog } from "./FormDialog";

export function AddFormButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={btn} onClick={() => setOpen(true)}>
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
        {t("Add")}
      </button>
      {open ? (
        <Portal>
          <FormDialog open onClose={() => setOpen(false)} form={null} />
        </Portal>
      ) : null}
    </>
  );
}

function CopyRow({ text, what }: { text: string; what: string }) {
  const toast = useToast();
  return (
    <div className="flex items-center gap-2">
      <input readOnly aria-label={what} value={text} onFocus={(e) => e.currentTarget.select()} className={input + " h-[34px] min-w-0 flex-1 font-mono text-[11px] text-app-ink-muted"} />
      <button
        type="button"
        className={btnRow}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            toast(t("Copied"));
          } catch {
            toast(t("Could not copy — select the text and copy it."), "error");
          }
        }}
      >
        <Copy size={14} aria-hidden="true" />
        {t("Copy")}
      </button>
    </div>
  );
}

type Target = { id: string; after: boolean; vertical: boolean };

/** Where a drop lands: the side of the card the pointer is on — left/right in a row of cards, top/bottom in one column. */
function dropSide(el: HTMLElement, e: DragEvent): { after: boolean; vertical: boolean } {
  const r = el.getBoundingClientRect();
  const vertical = r.width > window.innerWidth * 0.6;
  return { vertical, after: vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2 };
}

export function FormsList({ forms, baseUrl }: { forms: SiteForm[]; baseUrl: string }) {
  const [editing, setEditing] = useState<SiteForm | null>(null);
  const [order, setOrder] = useState(forms);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const toast = useToast();
  useEffect(() => setOrder(forms), [forms]);

  const drop = async () => {
    const at = target;
    const id = dragId;
    setDragId(null);
    setTarget(null);
    if (!id || !at) return;
    const ids = order.map((f) => f.id);
    const next = moveIdNextTo(ids, id, at.id, at.after);
    if (next.join() === ids.join()) return;
    const before = order;
    setOrder(next.map((x) => order.find((f) => f.id === x)!));
    try {
      await reorderForms(next);
    } catch {
      setOrder(before);
      toast(t("Something went wrong — try again."), "error");
    }
  };

  if (order.length === 0) {
    return (
      <p className="rounded-[20px] bg-white px-5 py-8 text-center text-[13px] text-app-ink-muted shadow-app-card-soft">
        {t("No forms yet. A form adds a visitor of your website to {clients} and {deals}.", {
          // The plural needs no article: «a appointment» was what «a {deal}» made of the services preset.
          clients: appConfig.clientNoun.many,
          deals: appConfig.dealNoun.many,
        })}
      </p>
    );
  }
  return (
    <>
      <div className={cardGrid}>
        {order.map((form) => {
          const url = `${baseUrl}${publicPath(form.id)}`;
          const asked = [t("Name"), ...formFields(form).map((f) => f.label)].join(", ");
          const mark = target?.id === form.id ? target : null;
          return (
            <article
              key={form.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", form.id);
                e.dataTransfer.effectAllowed = "move";
                setDragId(form.id);
              }}
              onDragEnd={() => {
                setDragId(null);
                setTarget(null);
              }}
              onDragOver={(e) => {
                if (!dragId || dragId === form.id) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                const side = dropSide(e.currentTarget, e);
                if (!mark || mark.after !== side.after || mark.vertical !== side.vertical) setTarget({ id: form.id, ...side });
              }}
              onDrop={(e) => {
                e.preventDefault();
                void drop();
              }}
              onClick={() => setEditing(form)}
              className={
                card +
                " relative cursor-pointer transition-[opacity,box-shadow] duration-[var(--duration-quick)] hover:shadow-app-menu " +
                (dragId === form.id ? "opacity-40" : "")
              }
            >
              {mark ? (
                <span
                  aria-hidden="true"
                  className={
                    "absolute rounded-full bg-app-foreground " +
                    (mark.vertical
                      ? "inset-x-4 h-0.5 " + (mark.after ? "-bottom-[9px]" : "-top-[9px]")
                      : "inset-y-4 w-0.5 " + (mark.after ? "-right-[9px]" : "-left-[9px]"))
                  }
                />
              ) : null}
              <div className="flex items-start justify-between gap-2">
                <h2 className={panelTitle + " [overflow-wrap:anywhere]"}>{form.name}</h2>
                {form.isExample ? <StatusPill tone="neutral" size="compact">{t("Example")}</StatusPill> : null}
              </div>
              <p className="mt-1 text-pretty text-[12px] text-app-ink-muted">{asked}</p>
              <div className="mt-4 space-y-3" onClick={(e) => e.stopPropagation()}>
                <div>
                  <span className={label}>{t("Link to the form")}</span>
                  <CopyRow text={url} what={t("Link to the form")} />
                </div>
                <div>
                  <span className={label}>{t("Embed on your website")}</span>
                  <CopyRow text={embedCode(url)} what={t("Embed on your website")} />
                </div>
                <a href={publicPath(form.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] text-app-foreground underline decoration-app-rule underline-offset-2 hover:decoration-app-foreground">
                  <ExternalLink size={13} aria-hidden="true" />
                  {t("Open the form")}
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <FormDialog open={!!editing} onClose={() => setEditing(null)} form={editing} />
    </>
  );
}
