"use client";

import { useEffect, useState, useTransition } from "react";

import { btn, btnGhost, ConfirmDialog, Dialog, textarea, useToast } from "@/apiway-kit/design-system";
import { deleteNote, updateNote } from "@/lib/history/actions";
import type { HistoryItem } from "@/lib/history/model";
import { t } from "@/lib/history/t";

/** A note's pop-up: change the text, or delete it. */
export function NoteDialog({ item, onClose }: { item: HistoryItem | null; onClose: () => void }) {
  const [text, setText] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  useEffect(() => setText(item?.text ?? ""), [item]);

  const run = (fn: () => Promise<void>, done: string) =>
    startTransition(async () => {
      try {
        await fn();
        toast(done);
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });

  const id = item?.noteId ?? "";
  return (
    <>
      <Dialog
        open={!!item && !confirming}
        title={t("Note")}
        size="question"
        onClose={onClose}
        footer={
          <>
            <button type="button" className="mr-auto whitespace-nowrap px-2 text-[14px] text-app-danger-soft hover:underline" onClick={() => setConfirming(true)}>
              {t("Delete")}
            </button>
            <button type="button" className={btnGhost} onClick={onClose}>
              {t("Cancel")}
            </button>
            <button
              type="button"
              className={btn}
              disabled={pending || !text.trim()}
              onClick={() => {
                onClose();
                run(() => updateNote(id, text), t("Saved"));
              }}
            >
              {t("Save")}
            </button>
          </>
        }
      >
        <textarea autoFocus aria-label={t("Note")} className={textarea + " min-h-32 max-sm:text-[16px]"} value={text} onChange={(e) => setText(e.target.value)} />
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title={t("Delete this note?")}
        description={t("This cannot be undone.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={() => {
          onClose();
          run(() => deleteNote(id), t("Deleted"));
        }}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
