"use client";

/**
 * The ONE bar that acts on the selected clients: count · actions · ✕. Pinned to the window, so it
 * never pushes the list around, and marked `data-keep-selection` so clicking it keeps the selection.
 */
import { UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { btnRow, ConfirmDialog, iconButton, menu, menuItem, useDismiss, useToast } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { deleteContacts, setResponsible } from "@/lib/contacts/actions";
import { isTeam, personName, type Person } from "@/lib/contacts/model";
import { t } from "@/lib/contacts/t";

export function SelectionBar({ ids, people, onClear, onDeleted }: { ids: string[]; people: Person[]; onClear: () => void; onDeleted: (ids: string[]) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);
  const toast = useToast();
  const router = useRouter();

  const remove = async () => {
    const list = [...ids];
    onDeleted(list); // gone from the list at once; the server catches up
    try {
      const n = await deleteContacts(list);
      toast(t("Deleted: {count}", { count: n }));
    } catch {
      toast(t("Something went wrong — try again."), "error");
      router.refresh();
    }
  };

  const assign = async (personId: string | null) => {
    setMenuOpen(false);
    try {
      await setResponsible(ids, personId);
      toast(t("Saved"));
      onClear();
    } catch {
      toast(t("Something went wrong — try again."), "error");
    }
  };

  return (
    <>
      {ids.length > 0 ? (
        <div data-keep-selection className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-app-pill bg-white py-1.5 pl-4 pr-1.5 shadow-app-menu">
          <span className="whitespace-nowrap text-[13px] font-medium text-app-foreground">{t("Selected: {count}", { count: ids.length })}</span>
          {isTeam ? (
            <div ref={menuRef} className="relative">
              <button type="button" className={btnRow} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
                <UserRound size={14} aria-hidden="true" />
                <span className="max-sm:hidden">{t("Set responsible")}</span>
              </button>
              {menuOpen ? (
                <div role="menu" className={"absolute bottom-full left-0 mb-2 max-h-72 overflow-y-auto " + menu}>
                  <button type="button" role="menuitem" className={menuItem} onClick={() => assign(null)}>
                    {t("Nobody")}
                  </button>
                  {people.map((p) => (
                    <button key={p.id} type="button" role="menuitem" className={menuItem} onClick={() => assign(p.id)}>
                      {personName(p.email) || p.email}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <button type="button" className={btnRow + " text-app-danger-soft"} onClick={() => setConfirming(true)}>
            {t("Delete")}
          </button>
          <button type="button" className={iconButton} aria-label={t("Clear selection")} onClick={onClear}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirming}
        title={t("Delete {count} {clients}?", { count: ids.length, clients: appConfig.clientNoun.many.toLowerCase() })}
        description={t("Their history goes too. This cannot be undone.")}
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
        onConfirm={() => void remove()}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
