"use server";

import { revalidatePath } from "next/cache";

import { publishedUrl } from "@/lib/app-url";
import { getContact, logActivity } from "@/lib/contacts/store";
import { requireViewer } from "@/lib/viewer";

import type { TaskInput } from "./model";
import { taskStore } from "./store";
import { t } from "./t";

function refresh(contactIds: (string | null | undefined)[]) {
  revalidatePath("/tasks");
  for (const id of contactIds) if (id) revalidatePath(`/contacts/${id}`);
}

function clean(input: TaskInput) {
  const title = String(input.title ?? "").trim().slice(0, 300);
  if (!title) throw new Error("title is required");
  const due = input.dueAt && !Number.isNaN(new Date(input.dueAt).getTime()) ? new Date(input.dueAt).toISOString() : null;
  const contactId = input.contactId && /^\d+$/.test(input.contactId) ? input.contactId : null;
  return { title, notes: String(input.notes ?? "").slice(0, 4000), dueAt: due, contactId };
}

async function contactRef(contactId: string | null) {
  const c = contactId ? await getContact(contactId) : null;
  if (!c) return { contact: null, contactUrl: undefined };
  const base = publishedUrl();
  return { contact: { id: c.id, name: c.name }, contactUrl: base ? `${base}/contacts/${c.id}` : undefined };
}

export async function createTask(input: TaskInput): Promise<void> {
  await requireViewer();
  const d = clean(input);
  const ref = await contactRef(d.contactId);
  await (await taskStore()).create({ title: d.title, notes: d.notes, dueAt: d.dueAt, ...ref });
  await logActivity({ contactId: ref.contact?.id ?? null, kind: "task", text: d.title });
  refresh([d.contactId]);
}

/**
 * Apiway keeps a task's client from the moment it was made, so moving a task to another client
 * makes it again for that client and removes the old one.
 */
export async function updateTask(id: string, input: TaskInput, previousContactId: string | null): Promise<void> {
  await requireViewer();
  const d = clean(input);
  if (d.contactId !== previousContactId) {
    const ref = await contactRef(d.contactId);
    await (await taskStore()).create({ title: d.title, notes: d.notes, dueAt: d.dueAt, ...ref });
    await (await taskStore()).remove(id);
    await logActivity({ contactId: ref.contact?.id ?? null, kind: "task", text: d.title });
  } else {
    await (await taskStore()).update(id, { title: d.title, notes: d.notes, dueAt: d.dueAt });
  }
  refresh([d.contactId, previousContactId]);
}

export async function setTaskDone(id: string, done: boolean, task: { title: string; contactId: string | null }): Promise<void> {
  await requireViewer();
  await (await taskStore()).update(id, { done });
  if (done) await logActivity({ contactId: task.contactId, kind: "task", text: t("Done: {title}", { title: task.title }) });
  refresh([task.contactId]);
}

export async function deleteTask(id: string, contactId: string | null): Promise<void> {
  await requireViewer();
  await (await taskStore()).remove(id);
  refresh([contactId]);
}
