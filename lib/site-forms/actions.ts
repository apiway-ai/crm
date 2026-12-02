"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";

import { appConfig } from "@/app.config";
import { query } from "@/lib/db";
import { requireViewer } from "@/lib/viewer";

import type { FormInput } from "./model";

function clean(input: FormInput) {
  const name = String(input.name ?? "").trim().slice(0, 120);
  if (!name) throw new Error("name is required");
  const known = new Set(appConfig.fields.map((f) => f.id));
  const fields = [...new Set((input.fields ?? []).filter((f) => known.has(f)))];
  return { name, fields: JSON.stringify(fields), successText: String(input.successText ?? "").trim().slice(0, 1000) };
}

export async function createForm(input: FormInput): Promise<string> {
  await requireViewer();
  const f = clean(input);
  const id = randomBytes(6).toString("hex");
  // A new form goes last (the list sorts by position, forms never dragged have none).
  await query(
    "insert into forms (id, name, fields, success_text, position) values ($1, $2, $3::jsonb, $4, (select max(position) + 1 from forms))",
    [id, f.name, f.fields, f.successText],
  );
  revalidatePath("/forms");
  return id;
}

const ID = /^[a-z0-9]{4,32}$/;

export async function updateForm(id: string, input: FormInput): Promise<void> {
  await requireViewer();
  if (!ID.test(id)) throw new Error("bad id");
  const f = clean(input);
  await query("update forms set name = $2, fields = $3::jsonb, success_text = $4 where id = $1", [id, f.name, f.fields, f.successText]);
  revalidatePath("/forms");
  revalidatePath(`/public/forms/${id}`);
}

export async function deleteForm(id: string): Promise<void> {
  await requireViewer();
  if (!ID.test(id)) return;
  await query("delete from forms where id = $1", [id]);
  revalidatePath("/forms");
}

/** The cards' order after a drag: every form gets its place (a person has a handful of forms). */
export async function reorderForms(ids: string[]): Promise<void> {
  await requireViewer();
  const list = ids.filter((id) => ID.test(id));
  if (!list.length) return;
  await query(
    `update forms set position = x.ord from unnest(string_to_array($1::text, ',')) with ordinality as x(id, ord) where forms.id = x.id`,
    [list.join(",")],
  );
  revalidatePath("/forms");
}
