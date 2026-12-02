"use client";

/** The task pop-up: add a task, or edit it (and delete it from here). */
import { useEffect, useState, useTransition } from "react";

import { btn, btnDangerGhost, btnGhost, ConfirmDialog, Dialog, dialogGrid, dialogHalf, dialogLabel, dialogWide, input, Select, textarea, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/actions";
import { toLocalInput, type Task, type TaskInput } from "@/lib/tasks/model";
import { t } from "@/lib/tasks/t";

export type ContactOption = { id: string; name: string };

export function TaskDialog({
  open,
  onClose,
  task,
  contacts,
  presetContactId = null,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  /** Null = a new task. */
  task: Task | null;
  contacts: ContactOption[];
  presetContactId?: string | null;
  onDeleted?: (id: string) => void;
}) {
  const [draft, setDraft] = useState<TaskInput>({ title: "", notes: "", dueAt: null, contactId: null });
  const [due, setDue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setDraft(task ? { title: task.title, notes: task.notes, dueAt: task.dueAt, contactId: task.contactId } : { title: "", notes: "", dueAt: null, contactId: presetContactId });
    setDue(toLocalInput(task?.dueAt ?? null));
    setInvalid(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  const save = () => {
    if (!draft.title.trim()) {
      setInvalid(true);
      return;
    }
    // The browser knows the person's zone; the server gets an exact moment.
    const payload = { ...draft, dueAt: due ? new Date(due).toISOString() : null };
    startTransition(async () => {
      try {
        if (task) await updateTask(task.id, payload, task.contactId);
        else await createTask(payload);
        toast(t("Saved"));
        onClose();
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  const remove = () => {
    if (!task) return;
    onClose();
    onDeleted?.(task.id);
    startTransition(async () => {
      try {
        await deleteTask(task.id, task.contactId);
        toast(t("Deleted"));
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  return (
    <>
      <Dialog
        open={open && !confirming}
        title={task ? task.title : t("Task")}
        onClose={onClose}
        footerStart={
          task ? (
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
              {task ? t("Save") : t("Add")}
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
            <span className={dialogLabel}>{t("What to do")}</span>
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
          <label className="block">
            <span className={dialogLabel}>{t("When")}</span>
            <input type="datetime-local" className={input + " max-sm:text-[16px]"} value={due} onChange={(e) => setDue(e.target.value)} />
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
              options={[{ value: "", label: "—" }, ...contacts.map((c) => ({ value: c.id, label: c.name }))]}
            />
          </div>
          <label className={"block " + dialogWide}>
            <span className={dialogLabel}>{t("Notes")}</span>
            <textarea className={textarea + " max-sm:text-[16px]"} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
          </label>
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title={t("Delete this task?")}
        description={t("This cannot be undone.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
