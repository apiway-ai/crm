import type { ApiwayTask } from "@/apiway-kit/sdk";
import { card, panelTitle } from "@/apiway-kit/design-system";
import { contactOptions } from "@/lib/contacts/store";
import { taskStore } from "@/lib/tasks/store";
import { t } from "@/lib/tasks/t";

import { AddTaskButton } from "./AddTaskButton";
import { ContactTaskList } from "./ContactTaskList";

/** A section of the client's card (slot "contact-card"): this client's open tasks. */
export async function ContactTasks({ contactId }: { contactId: string }) {
  const store = await taskStore();
  let tasks: ApiwayTask[] | null = null;
  if (store.allowed) tasks = await store.list({ contactId }).catch(() => null);
  const contacts = tasks ? await contactOptions() : [];
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={panelTitle}>{t("Tasks")}</h2>
        {tasks ? <AddTaskButton contacts={contacts} contactId={contactId} size="card" /> : null}
      </div>
      {tasks ? (
        <ContactTaskList tasks={tasks} contacts={contacts} nowIso={new Date().toISOString()} />
      ) : (
        <p className="mt-3 text-[13px] text-app-ink-muted">{t("Tasks work in the preview and the published app on Apiway — they are kept in your Apiway calendar.")}</p>
      )}
    </section>
  );
}
