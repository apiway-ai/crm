import { ApiwayError, type ApiwayTask } from "@/apiway-kit/sdk";
import { pageTitle } from "@/apiway-kit/design-system";
import { AddTaskButton } from "@/components/tasks/AddTaskButton";
import { TaskList } from "@/components/tasks/TaskList";
import { Shell } from "@/components/Shell";
import { contactOptions } from "@/lib/contacts/store";
import { taskStore } from "@/lib/tasks/store";
import { t } from "@/lib/tasks/t";

/** Open tasks: in the owner's Apiway calendar on Apiway, in the app's own table elsewhere (lib/tasks/store.ts). */
export default async function TasksPage() {
  const store = await taskStore();
  const available = store.allowed;
  let tasks: ApiwayTask[] = [];
  let problem: string | null = null;
  if (available) {
    try {
      tasks = await store.list();
    } catch (e) {
      problem = e instanceof ApiwayError ? e.message : t("Apiway is not reachable right now.");
    }
  }
  const contacts = available ? await contactOptions() : [];
  return (
    <Shell active="tasks" action={available ? <AddTaskButton contacts={contacts} /> : undefined}>
      <h1 className={pageTitle + " mb-3"}>{t("Tasks")}</h1>
      {!available || problem ? (
        <p className="rounded-[20px] bg-white px-5 py-6 text-[13px] text-app-ink-muted shadow-app-card-soft">
          {problem ?? t("Tasks work in the preview and the published app on Apiway — they are kept in your Apiway calendar.")}
        </p>
      ) : (
        <TaskList tasks={tasks} contacts={contacts} nowIso={new Date().toISOString()} />
      )}
    </Shell>
  );
}
