"use client";

/**
 * All open tasks in four groups — Overdue, Today, Upcoming, No date. "Today" is the READER's today:
 * the first render uses UTC (the server's view, so both agree), then the reader's own zone.
 * Ticking a task off removes it at once; the server catches up.
 */
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/apiway-kit/design-system";
import { useReaderZone } from "@/components/contacts/use-reader-zone";
import { setTaskDone } from "@/lib/tasks/actions";
import { byDue, groupOf, GROUPS, type Task } from "@/lib/tasks/model";
import { t } from "@/lib/tasks/t";

import { TaskDialog, type ContactOption } from "./TaskDialog";
import { TaskItem } from "./TaskItem";

export function TaskList({ tasks, contacts, nowIso }: { tasks: Task[]; contacts: ContactOption[]; nowIso: string }) {
  const zone = useReaderZone();
  const [now, setNow] = useState(() => new Date(nowIso));
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Task | null>(null);
  const toast = useToast();

  useEffect(() => setNow(new Date()), []);
  useEffect(() => setHidden(new Set()), [tasks]);

  const groups = useMemo(() => {
    const open = tasks.filter((x) => !hidden.has(x.id)).sort(byDue);
    return GROUPS.map((g) => ({ ...g, tasks: open.filter((x) => groupOf(x, now, zone) === g.id) })).filter((g) => g.tasks.length > 0);
  }, [tasks, hidden, now, zone]);

  const done = async (task: Task) => {
    setHidden((h) => new Set(h).add(task.id));
    try {
      await setTaskDone(task.id, true, { title: task.title, contactId: task.contactId });
      toast(t("Done"));
    } catch {
      setHidden((h) => {
        const next = new Set(h);
        next.delete(task.id);
        return next;
      });
      toast(t("Something went wrong — try again."), "error");
    }
  };

  return (
    <>
      {groups.length === 0 ? (
        <p className="rounded-[20px] bg-white px-5 py-8 text-center text-[13px] text-app-ink-muted shadow-app-card-soft">{t("No open tasks. Add one with the button at the top.")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {groups.map((g) => (
            <section key={g.id} aria-label={t(g.label)}>
              <h2 className={"mb-2 flex items-center gap-2 px-1 text-[13px] font-medium " + (g.id === "overdue" ? "text-app-danger-soft" : "text-app-foreground")}>
                {t(g.label)}
                <span className="text-[12px] font-normal text-app-ink-muted">{g.tasks.length}</span>
              </h2>
              <div className="space-y-2">
                {g.tasks.map((task) => (
                  <TaskItem key={task.id} task={task} late={g.id === "overdue"} zone={zone} onOpen={() => setEditing(task)} onToggle={() => void done(task)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <TaskDialog open={!!editing} onClose={() => setEditing(null)} task={editing} contacts={contacts} onDeleted={(id) => setHidden((h) => new Set(h).add(id))} />
    </>
  );
}
