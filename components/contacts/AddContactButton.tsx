"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { btn } from "@/apiway-kit/design-system";
import type { Person } from "@/lib/contacts/model";
import { t } from "@/lib/contacts/t";

import { ContactDialog } from "./ContactDialog";
import { Portal } from "./Portal";

/** The client list's ONE primary action. The new client appears at the top of the list. */
export function AddContactButton({ people }: { people: Person[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={btn} onClick={() => setOpen(true)}>
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
        {t("Add")}
      </button>
      {open ? (
        <Portal>
          <ContactDialog open onClose={() => setOpen(false)} contact={null} people={people} />
        </Portal>
      ) : null}
    </>
  );
}
