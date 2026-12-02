"use client";

/** The period control (the look of Apiway's PeriodPicker): a white pill that opens the presets. Each preset is a link. */
import { CalendarDays, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { btnHeaderWhite, CheckGlyph, menu, menuItem, useDismiss } from "@/apiway-kit/design-system";
import { PERIODS, type PeriodId } from "@/lib/dashboard/period";
import { t } from "@/lib/dashboard/t";

export function PeriodPicker({ value }: { value: PeriodId }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const current = PERIODS.find((p) => p.id === value) ?? PERIODS[2];
  return (
    <div ref={ref} className="relative">
      <button type="button" className={btnHeaderWhite} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <CalendarDays size={16} aria-hidden="true" />
        {t(current.label)}
        <ChevronDown size={14} aria-hidden="true" className={"transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open ? (
        <div role="menu" className={"absolute right-0 z-40 mt-1.5 " + menu}>
          {PERIODS.map((p) => (
            <Link key={p.id} role="menuitem" href={`/dashboard?p=${p.id}`} onClick={close} className={menuItem + " justify-between gap-6" + (p.id === value ? " font-medium" : "")}>
              {t(p.label)}
              {p.id === value ? <CheckGlyph /> : null}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
