"use client";

/** The form's pop-up: name, which fields to ask, the thank-you text — and delete. */
import { useEffect, useState, useTransition } from "react";

import { btn, btnDangerGhost, btnGhost, ConfirmDialog, Dialog, dialogGrid, dialogHalf, dialogLabel, input, Switch, textarea, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { createForm, deleteForm, updateForm } from "@/lib/site-forms/actions";
import { defaultFormFields, type FormInput, type SiteForm } from "@/lib/site-forms/model";
import { t } from "@/lib/site-forms/t";

export function FormDialog({ open, onClose, form }: { open: boolean; onClose: () => void; form: SiteForm | null }) {
  const [draft, setDraft] = useState<FormInput>({ name: "", fields: [], successText: "" });
  const [invalid, setInvalid] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setDraft(form ? { name: form.name, fields: form.fields, successText: form.successText } : { name: t("Website form"), fields: defaultFormFields(), successText: "" });
    setInvalid(false);
  }, [open, form]);

  const run = (fn: () => Promise<unknown>, done: string) =>
    startTransition(async () => {
      try {
        await fn();
        toast(done);
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });

  const save = () => {
    if (!draft.name.trim()) {
      setInvalid(true);
      return;
    }
    onClose();
    run(() => (form ? updateForm(form.id, draft) : createForm(draft)), t("Saved"));
  };

  const toggle = (id: string, on: boolean) => setDraft({ ...draft, fields: on ? [...draft.fields, id] : draft.fields.filter((f) => f !== id) });

  return (
    <>
      <Dialog
        open={open && !confirming}
        title={form ? form.name : t("Website form")}
        onClose={onClose}
        footerStart={
          form ? (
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
              {form ? t("Save") : t("Add")}
            </button>
          </>
        }
      >
        <div className={dialogGrid}>
          <label className={"block " + dialogHalf}>
            <span className={dialogLabel}>{t("Form name")}</span>
            <input
              className={input + " max-sm:text-[16px]" + (invalid ? " border-app-danger-soft" : "")}
              value={draft.name}
              onChange={(e) => {
                setInvalid(false);
                setDraft({ ...draft, name: e.target.value });
              }}
            />
          </label>
          <div className={dialogHalf + " sm:row-span-2"}>
            <span className={dialogLabel}>{t("Fields to ask")}</span>
            <p className="mb-2 text-[12px] text-app-ink-muted">{t("Name is always asked.")}</p>
            <ul className="divide-y divide-app-edge rounded-app-xl border border-app-edge">
              {appConfig.fields.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="text-[13px] text-app-foreground">{f.label}</span>
                  <Switch ariaLabel={f.label} on={draft.fields.includes(f.id)} onToggle={(on) => toggle(f.id, on)} />
                </li>
              ))}
            </ul>
          </div>
          <label className={"block " + dialogHalf}>
            <span className={dialogLabel}>{t("Thank-you text")}</span>
            <textarea
              className={textarea + " max-sm:text-[16px]"}
              placeholder={t("Thank you! We will get back to you soon.")}
              value={draft.successText}
              onChange={(e) => setDraft({ ...draft, successText: e.target.value })}
            />
          </label>
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title={t("Delete this form?")}
        description={t("The link stops working. Requests already sent stay.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={() => {
          onClose();
          if (form) run(() => deleteForm(form.id), t("Deleted"));
        }}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
