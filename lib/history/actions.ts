"use server";

import { revalidatePath } from "next/cache";

import { one, query } from "@/lib/db";
import { requireViewer } from "@/lib/viewer";
import { viewer } from "@/lib/viewer";

function checkText(text: string): string {
  const v = String(text ?? "").trim().slice(0, 5000);
  if (!v) throw new Error("empty note");
  return v;
}

export async function addNote(contactId: string, text: string): Promise<void> {
  await requireViewer();
  if (!/^\d+$/.test(contactId)) throw new Error("bad id");
  await query("insert into notes (contact_id, text, author) values ($1, $2, $3)", [contactId, checkText(text), (await viewer())?.email ?? null]);
  revalidatePath(`/contacts/${contactId}`);
}

export async function updateNote(id: string, text: string): Promise<void> {
  await requireViewer();
  if (!/^\d+$/.test(id)) throw new Error("bad id");
  const row = await one<{ contact_id: string }>("update notes set text = $2 where id = $1 returning contact_id::text as contact_id", [id, checkText(text)]);
  if (row) revalidatePath(`/contacts/${row.contact_id}`);
}

export async function deleteNote(id: string): Promise<void> {
  await requireViewer();
  if (!/^\d+$/.test(id)) return;
  const row = await one<{ contact_id: string }>("delete from notes where id = $1 returning contact_id::text as contact_id", [id]);
  if (row) revalidatePath(`/contacts/${row.contact_id}`);
}
