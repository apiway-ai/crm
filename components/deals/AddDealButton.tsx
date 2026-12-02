"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { btn } from "@/apiway-kit/design-system";
import type { Person } from "@/lib/contacts/model";
import { t } from "@/lib/deals/t";

import { Portal } from "@/components/contacts/Portal";

import { DealDialog, type ContactOption } from "./DealDialog";

/** The board's ONE primary action. The new card lands at the top of its column. */
export function AddDealButton({ contacts, people }: { contacts: ContactOption[]; people: Person[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={btn} onClick={() => setOpen(true)}>
        <Plus size={16} strokeWidth={2} aria-hidden="true" />
        {t("Add")}
      </button>
      {open ? (
        <Portal>
          <DealDialog open onClose={() => setOpen(false)} deal={null} contacts={contacts} people={people} />
        </Portal>
      ) : null}
    </>
  );
}
