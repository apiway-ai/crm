"use client";

/** Why a deal was lost: a list of common reasons, and "Other" for the person's own words. */
import { useState } from "react";

import { btn, btnGhost, Dialog, dialogLabel, input } from "@/apiway-kit/design-system";
import { LOST_REASONS } from "@/lib/deals/model";
import { t } from "@/lib/deals/t";

const chip = "inline-flex h-9 items-center whitespace-nowrap rounded-app-pill border px-3.5 text-[13px] transition-colors ";

export function LostReasonField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const reasons = LOST_REASONS.map((r) => t(r));
  const [other, setOther] = useState(!!value && !reasons.includes(value));
  const pick = (reason: string | null) => {
    setOther(reason === null);
    onChange(reason ?? "");
  };
  return (
    <div>
      <span className={dialogLabel}>{t("Why was it lost?")}</span>
      <div className="flex flex-wrap gap-2">
        {reasons.map((r) => (
          <button key={r} type="button" aria-pressed={!other && value === r} onClick={() => pick(r)} className={chip + (!other && value === r ? "border-app-foreground bg-app-foreground text-app-bg" : "border-app-rule bg-app-bg text-app-foreground hover:bg-app-hover")}>
            {r}
          </button>
        ))}
        <button type="button" aria-pressed={other} onClick={() => pick(null)} className={chip + (other ? "border-app-foreground bg-app-foreground text-app-bg" : "border-app-rule bg-app-bg text-app-foreground hover:bg-app-hover")}>
          {t("Other…")}
        </button>
      </div>
      {other ? <input autoFocus className={input + " mt-3 max-sm:text-[16px]"} placeholder={t("In a few words")} value={value} onChange={(e) => onChange(e.target.value)} /> : null}
    </div>
  );
}

/** Asked when a card is dropped on "Lost". Cancel puts the card back. */
export function LostReasonDialog({ open, title, onConfirm, onCancel }: { open: boolean; title: string; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog
      open={open}
      title={title}
      size="question"
      onClose={() => {
        setReason("");
        onCancel();
      }}
      footer={
        <>
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              setReason("");
              onCancel();
            }}
          >
            {t("Cancel")}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
            }}
          >
            {t("Mark as lost")}
          </button>
        </>
      }
    >
      <LostReasonField value={reason} onChange={setReason} />
    </Dialog>
  );
}
