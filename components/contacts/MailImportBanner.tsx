"use client";

import { useState } from "react";

import { ConfirmDialog, btn, btnGhost, useToast } from "@/apiway-kit/design-system";
import { importClientsFromMail, removeClientsFromMail } from "@/lib/contacts/mail-import";
import { t } from "@/lib/contacts/t";

/**
 * Two states of one line above the client list:
 *   – the list is empty: "Start with the people from your mail" and one button;
 *   – clients from the mail are in: say so, and "Remove these" takes exactly them away.
 */
export function MailImportBanner({ fromMail, empty }: { fromMail: number; empty: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (fromMail > 0) {
    return (
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-[16px] bg-white px-4 py-3 text-[13px] shadow-app-card-soft">
        <span className="min-w-0 flex-1 text-pretty text-app-foreground">{t("{n} of these came from your mail, so there is something to start with. You can remove them.", { n: fromMail })}</span>
        <button type="button" className={btnGhost + " !h-9 whitespace-nowrap"} onClick={() => setConfirm(true)}>
          {t("Remove these")}
        </button>
        <ConfirmDialog
          open={confirm}
          title={t("Remove the clients from your mail?")}
          description={t("Only the {n} that came from your mail. Everyone you added yourself stays.", { n: fromMail })}
          confirmLabel={t("Remove")}
          cancelLabel={t("Cancel")}
          onClose={() => setConfirm(false)}
          onConfirm={async () => {
            setConfirm(false);
            const n = await removeClientsFromMail();
            toast(t("Removed {n}", { n }));
          }}
        />
      </div>
    );
  }
  if (!empty) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-[16px] bg-white px-4 py-3 text-[13px] shadow-app-card-soft">
      <span className="min-w-0 flex-1 text-pretty text-app-foreground">{t("Start with the people you already write to — Apiway found them in your mail. You can remove them later.")}</span>
      <button
        type="button"
        className={btn + " !h-9 whitespace-nowrap"}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await importClientsFromMail();
          setBusy(false);
          if (r.ok) toast(r.added ? t("Added {n} from your mail", { n: r.added }) : t("Nothing new in your mail yet"));
          else toast(r.message, r.asked ? undefined : "error");
        }}
      >
        {busy ? t("Bringing them in…") : t("Bring them in")}
      </button>
    </div>
  );
}
