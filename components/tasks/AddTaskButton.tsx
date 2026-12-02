"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { btn, btnCard } from "@/apiway-kit/design-system";
import { t } from "@/lib/tasks/t";

import { Portal } from "@/components/contacts/Portal";

import { TaskDialog, type ContactOption } from "./TaskDialog";

/** "Add" — the page's primary action (`size="page"`) or a card's own button (`size="card"`). */
export function AddTaskButton({ contacts, contactId = null, size = "page" }: { contacts: ContactOption[]; contactId?: string | null; size?: "page" | "card" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={size === "page" ? btn : btnCard} onClick={() => setOpen(true)}>
        <Plus size={size === "page" ? 16 : 14} strokeWidth={2} aria-hidden="true" />
        {t("Add")}
      </button>
      {open ? (
        <Portal>
          <TaskDialog open onClose={() => setOpen(false)} task={null} contacts={contacts} presetContactId={contactId} />
        </Portal>
      ) : null}
    </>
  );
}
