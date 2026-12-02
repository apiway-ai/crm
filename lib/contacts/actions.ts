"use server";

import { revalidatePath } from "next/cache";

import { one, query } from "@/lib/db";
import { emit } from "@/lib/public-api";
import { requireViewer } from "@/lib/viewer";

import { cleanData, type ContactDraft } from "./model";
import { logActivity } from "./store";
import { t } from "./t";

function ids(list: string[]): string {
  const ok = list.filter((id) => /^\d+$/.test(id));
  return ok.join(",");
}

function checkDraft(draft: ContactDraft): { name: string; data: string; responsible: string | null } {
  const name = String(draft.name ?? "").trim().slice(0, 200);
  if (!name) throw new Error("name is required");
  const responsible = typeof draft.responsible === "string" && draft.responsible ? draft.responsible.slice(0, 200) : null;
  return { name, data: JSON.stringify(cleanData(draft.data ?? {})), responsible };
}

export async function createContact(draft: ContactDraft): Promise<string> {
  await requireViewer();
  const c = checkDraft(draft);
  const row = await one<{ id: string }>(
    "insert into contacts (name, data, responsible) values ($1, $2::jsonb, $3) returning id::text as id",
    [c.name, c.data, c.responsible],
  );
  await logActivity({ contactId: row!.id, kind: "created", text: t("Added by hand") });
  void emit("contact.created", { id: row!.id, name: c.name, ...(JSON.parse(c.data) as Record<string, string>) });
  revalidatePath("/contacts");
  return row!.id;
}

export async function updateContact(id: string, draft: ContactDraft): Promise<void> {
  await requireViewer();
  if (!/^\d+$/.test(id)) throw new Error("bad id");
  const c = checkDraft(draft);
  await query("update contacts set name = $2, data = $3::jsonb, responsible = $4, updated_at = now() where id = $1", [id, c.name, c.data, c.responsible]);
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
}

export async function deleteContacts(list: string[]): Promise<number> {
  await requireViewer();
  const joined = ids(list);
  if (!joined) return 0;
  const rows = await query<{ id: string }>("delete from contacts where id = any(string_to_array($1::text, ',')::bigint[]) returning id::text as id", [joined]);
  revalidatePath("/contacts");
  return rows.length;
}

export async function setResponsible(list: string[], personId: string | null): Promise<void> {
  await requireViewer();
  const joined = ids(list);
  if (!joined) return;
  await query("update contacts set responsible = $2, updated_at = now() where id = any(string_to_array($1::text, ',')::bigint[])", [
    joined,
    personId ? personId.slice(0, 200) : null,
  ]);
  revalidatePath("/contacts");
}
