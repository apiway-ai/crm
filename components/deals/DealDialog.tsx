"use client";

/** The deal pop-up: add one, or edit it (and delete it from here). */
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { btn, btnDangerGhost, btnGhost, ConfirmDialog, Dialog, dialogGrid, dialogHalf, dialogLabel, dialogWide, input, Select, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { isTeam, personName, type Person } from "@/lib/contacts/model";
import { createDeal, deleteDeal, updateDeal } from "@/lib/deals/actions";
import { boardColumns, columnOf, LOST, parseAmount, type Deal, type DealInput } from "@/lib/deals/model";
import { t } from "@/lib/deals/t";

import { LostReasonField } from "./LostReasonField";

export type ContactOption = { id: string; name: string };

export function DealDialog({
  open,
  onClose,
  deal,
  contacts,
  people,
  preset,
}: {
  open: boolean;
  onClose: () => void;
  /** Null = a new deal. */
  deal: Deal | null;
  contacts: ContactOption[];
  people: Person[];
  /** Starting values for a new deal (e.g. the client whose card it is added from). */
  preset?: Partial<DealInput>;
}) {
  const [draft, setDraft] = useState<DealInput>({ title: "", contactId: null, amount: 0, stage: "s1", responsible: null });
  const [amountText, setAmountText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const first = appConfig.stages[0]?.id ?? "s1";
    const start: DealInput = deal
      ? { title: deal.title, contactId: deal.contactId, amount: deal.amount, stage: columnOf(deal.stage), responsible: deal.responsible, lostReason: deal.lostReason }
      : { title: "", contactId: null, amount: 0, stage: first, responsible: null, ...preset };
    setDraft(start);
    setAmountText(start.amount ? String(start.amount) : "");
    setInvalid(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deal]);

  const save = () => {
    if (!draft.title.trim()) {
      setInvalid(true);
      return;
    }
    const payload = { ...draft, amount: parseAmount(amountText) };
    startTransition(async () => {
      try {
        if (deal) await updateDeal(deal.id, payload);
        else await createDeal(payload);
        toast(t("Saved"));
        onClose();
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  const remove = () => {
    if (!deal) return;
    onClose();
    startTransition(async () => {
      try {
        await deleteDeal(deal.id);
        toast(t("Deleted"));
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  const contactOptions = [{ value: "", label: t("No {client}", { client: appConfig.clientNoun.one.toLowerCase() }) }, ...contacts.map((c) => ({ value: c.id, label: c.name }))];

  return (
    <>
      <Dialog
        open={open && !confirming}
        title={deal ? deal.title : appConfig.dealNoun.one}
        onClose={onClose}
        footerStart={
          deal ? (
            <button type="button" className={btnDangerGhost} onClick={() => setConfirming(true)}>
              {t("Delete")}
            </button>
          ) : null
        }
        footer={
          <>
            <button type="button" className={btnGhost} onClick={onClose}>
              {t("Cancel")}
            </button>
            <button type="button" className={btn} disabled={pending} onClick={save}>
              {deal ? t("Save") : t("Add")}
            </button>
          </>
        }
      >
        <form
          className={dialogGrid}
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className={"block " + dialogHalf}>
            <span className={dialogLabel}>{t("Title")}</span>
            <input
              autoFocus
              className={input + " max-sm:text-[16px]" + (invalid ? " border-app-danger-soft" : "")}
              value={draft.title}
              onChange={(e) => {
                setInvalid(false);
                setDraft({ ...draft, title: e.target.value });
              }}
            />
          </label>
          <div>
            <span className={dialogLabel}>{appConfig.clientNoun.one}</span>
            <Select
              ariaLabel={appConfig.clientNoun.one}
              searchable
              searchPlaceholder={t("Search")}
              emptyText={t("Nobody matches this search.")}
              value={draft.contactId ?? ""}
              onChange={(v) => setDraft({ ...draft, contactId: v || null })}
              options={contactOptions}
            />
            {deal?.contactId ? (
              <Link href={`/contacts/${deal.contactId}`} className="mt-1.5 inline-block whitespace-nowrap text-[12px] text-app-ink-muted underline-offset-2 hover:underline">
                {t("Open the card")}
              </Link>
            ) : null}
          </div>
          <div className="contents">
            <label className="block">
              <span className={dialogLabel}>{t("Amount, {currency}", { currency: appConfig.currency })}</span>
              <input className={input + " max-sm:text-[16px]"} inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} placeholder="0" />
            </label>
            <div>
              <span className={dialogLabel}>{t("Stage")}</span>
              <Select ariaLabel={t("Stage")} value={draft.stage} onChange={(v) => setDraft({ ...draft, stage: v })} options={boardColumns().map((c) => ({ value: c.id, label: c.name }))} />
            </div>
          </div>
          {draft.stage === LOST ? (
            <div className={dialogWide}>
              <LostReasonField value={draft.lostReason ?? ""} onChange={(v) => setDraft({ ...draft, lostReason: v })} />
            </div>
          ) : null}
          {isTeam ? (
            <div>
              <span className={dialogLabel}>{t("Responsible")}</span>
              <Select
                ariaLabel={t("Responsible")}
                value={draft.responsible ?? ""}
                onChange={(v) => setDraft({ ...draft, responsible: v || null })}
                options={[{ value: "", label: t("Nobody") }, ...people.map((p) => ({ value: p.id, label: personName(p.email) || p.email }))]}
              />
            </div>
          ) : null}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title={t("Delete {name}?", { name: deal?.title ?? "" })}
        description={t("This cannot be undone.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
