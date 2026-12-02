"use client";

import { useEffect, useState } from "react";

import { useToast } from "@/apiway-kit/design-system";
import { useReaderZone } from "@/components/contacts/use-reader-zone";
import { setTaskDone } from "@/lib/tasks/actions";
import { byDue, groupOf, type Task } from "@/lib/tasks/model";
import { t } from "@/lib/tasks/t";

import { TaskDialog, type ContactOption } from "./TaskDialog";
import { TaskItem } from "./TaskItem";

export function ContactTaskList({ tasks, contacts, nowIso }: { tasks: Task[]; contacts: ContactOption[]; nowIso: string }) {
  const zone = useReaderZone();
  const [now, setNow] = useState(() => new Date(nowIso));
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Task | null>(null);
  const toast = useToast();
  useEffect(() => setNow(new Date()), []);
  useEffect(() => setHidden(new Set()), [tasks]);

  const open = tasks.filter((x) => !hidden.has(x.id)).sort(byDue);
  const done = async (task: Task) => {
    setHidden((h) => new Set(h).add(task.id));
    try {
      await setTaskDone(task.id, true, { title: task.title, contactId: task.contactId });
      toast(t("Done"));
    } catch {
      setHidden(new Set());
      toast(t("Something went wrong — try again."), "error");
    }
  };

  return (
    <>
      {open.length === 0 ? (
        <p className="mt-3 text-[13px] text-app-ink-muted">{t("No open tasks.")}</p>
      ) : (
        <div className="mt-3 space-y-2">
          {open.map((task) => (
            <TaskItem key={task.id} task={task} showClient={false} late={groupOf(task, now, zone) === "overdue"} zone={zone} onOpen={() => setEditing(task)} onToggle={() => void done(task)} />
          ))}
        </div>
      )}
      <TaskDialog open={!!editing} onClose={() => setEditing(null)} task={editing} contacts={contacts} onDeleted={(id) => setHidden((h) => new Set(h).add(id))} />
    </>
  );
}
