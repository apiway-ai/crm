"use client";

/**
 * One task as a card (the look of Apiway's TaskCard): a round check, the title, then one line of
 * what matters — the client, when, and whether it is late. The card opens its pop-up.
 */
import { Circle, CircleCheck } from "lucide-react";
import Link from "next/link";

import { whenText } from "@/lib/contacts/model";
import type { Task } from "@/lib/tasks/model";
import { t } from "@/lib/tasks/t";

export function TaskItem({ task, late, zone, showClient = true, onOpen, onToggle }: { task: Task; late: boolean; zone: string | undefined; showClient?: boolean; onOpen: () => void; onToggle: () => void }) {
  return (
    <article onClick={onOpen} className="flex cursor-pointer items-start gap-2.5 rounded-app-lg border border-app-edge bg-app-bg px-3.5 py-3 transition-colors hover:border-app-rule">
      <button
        type="button"
        aria-label={task.done ? t("Mark as not done") : t("Mark as done")}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className="-m-1 mt-[-3px] flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-app-foreground transition-colors hover:bg-app-plane"
      >
        {task.done ? <CircleCheck size={18} className="text-app-ok" aria-hidden="true" /> : <Circle size={18} className="text-app-ink-soft" aria-hidden="true" />}
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onOpen} className={"block w-full text-left text-[13px] font-semibold leading-[18px] [overflow-wrap:anywhere] " + (task.done ? "text-app-ink-soft line-through" : "text-app-foreground")}>
          {task.title}
        </button>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-app-ink-muted">
          {showClient && task.contactId && task.contactName ? (
            <>
              <Link href={`/contacts/${task.contactId}`} onClick={(e) => e.stopPropagation()} className="underline-offset-2 hover:text-app-foreground hover:underline">
                {task.contactName}
              </Link>
              {task.dueAt ? <span aria-hidden="true">·</span> : null}
            </>
          ) : null}
          {task.dueAt ? (
            <span className={late ? "text-app-danger-soft" : ""} suppressHydrationWarning>
              {whenText(task.dueAt, zone, true)}
            </span>
          ) : null}
        </p>
        {task.notes ? <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[12px] leading-4 text-app-ink-soft">{task.notes}</p> : null}
      </div>
    </article>
  );
}
