"use client";

/**
 * The client pop-up: add a client, or edit one (and delete it from here). Fields come from
 * `appConfig.fields`, each drawn by its type.
 */
import { useEffect, useState, useTransition } from "react";

import { btn, btnDangerGhost, btnGhost, ConfirmDialog, Dialog, dialogGrid, dialogHalf, dialogLabel, input, Select, textarea, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import type { ConfigField } from "@/lib/app-config";
import { createContact, deleteContacts, updateContact } from "@/lib/contacts/actions";
import { isTeam, personName, type Contact, type ContactDraft, type Person } from "@/lib/contacts/model";
import { t } from "@/lib/contacts/t";

const INPUT_TYPE: Record<string, string> = { number: "number", date: "date", phone: "tel", email: "email", url: "url", text: "text" };

export function FieldInput({ field, value, onChange }: { field: ConfigField; value: string; onChange: (v: string) => void }) {
  if (field.type === "select") {
    return (
      <Select
        ariaLabel={field.label}
        value={value}
        onChange={onChange}
        options={[{ value: "", label: "—" }, ...(field.options ?? []).map((o) => ({ value: o, label: o }))]}
      />
    );
  }
  if (field.id === "notes") return <textarea className={textarea + " max-sm:text-[16px]"} value={value} onChange={(e) => onChange(e.target.value)} />;
  return (
    <input
      className={input + " max-sm:text-[16px]"}
      type={INPUT_TYPE[field.type] ?? "text"}
      inputMode={field.type === "number" ? "decimal" : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function peopleOptions(people: Person[]) {
  return [{ value: "", label: t("Nobody") }, ...people.map((p) => ({ value: p.id, label: personName(p.email) || p.email }))];
}

export function ContactDialog({
  open,
  onClose,
  contact,
  people,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  /** Null = a new client. */
  contact: Contact | null;
  people: Person[];
  onSaved?: (id: string) => void;
  onDeleted?: () => void;
}) {
  const empty: ContactDraft = { name: "", data: {}, responsible: null };
  const [draft, setDraft] = useState<ContactDraft>(empty);
  const [confirming, setConfirming] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setDraft(contact ? { name: contact.name, data: { ...contact.data }, responsible: contact.responsible } : empty);
      setInvalid(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contact]);

  const save = () => {
    if (!draft.name.trim()) {
      setInvalid(true);
      return;
    }
    startTransition(async () => {
      try {
        if (contact) await updateContact(contact.id, draft);
        const id = contact ? contact.id : await createContact(draft);
        toast(t("Saved"));
        onClose();
        onSaved?.(id);
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  const remove = () => {
    if (!contact) return;
    onClose();
    startTransition(async () => {
      try {
        await deleteContacts([contact.id]);
        toast(t("Deleted"));
        onDeleted?.();
      } catch {
        toast(t("Something went wrong — try again."), "error");
      }
    });
  };

  return (
    <>
      <Dialog
        open={open && !confirming}
        title={contact ? contact.name : appConfig.clientNoun.one}
        onClose={onClose}
        footerStart={
          contact ? (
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
              {contact ? t("Save") : t("Add")}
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
            <span className={dialogLabel}>{t("Name")}</span>
            <input
              autoFocus
              className={input + " max-sm:text-[16px]" + (invalid ? " border-app-danger-soft" : "")}
              value={draft.name}
              onChange={(e) => {
                setInvalid(false);
                setDraft({ ...draft, name: e.target.value });
              }}
            />
          </label>
          {appConfig.fields.map((f) => (
            <div key={f.id}>
              <span className={dialogLabel}>{f.label}</span>
              <FieldInput field={f} value={draft.data[f.id] ?? ""} onChange={(v) => setDraft({ ...draft, data: { ...draft.data, [f.id]: v } })} />
            </div>
          ))}
          {isTeam ? (
            <div>
              <span className={dialogLabel}>{t("Responsible")}</span>
              <Select ariaLabel={t("Responsible")} value={draft.responsible ?? ""} onChange={(v) => setDraft({ ...draft, responsible: v || null })} options={peopleOptions(people)} />
            </div>
          ) : null}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title={t("Delete {name}?", { name: contact?.name ?? "" })}
        description={t("Their history goes too. This cannot be undone.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
