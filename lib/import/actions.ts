"use server";

import { revalidatePath } from "next/cache";

import { appConfig } from "@/app.config";
import { query } from "@/lib/db";
import { requireViewer } from "@/lib/viewer";
import { cleanData, phoneKey } from "@/lib/contacts/model";

import type { ImportRow } from "./mapping";
import { t } from "./t";

export type ImportResult = { added: number; duplicates: number; noName: number };

const MAX_ROWS = 1000;

/**
 * One batch of rows from the file (the dialog sends the file in batches). A row without a name is
 * skipped; a row whose email or phone already belongs to a client — or to an earlier row — is a
 * duplicate and skipped too.
 */
export async function importContacts(rows: ImportRow[], fileName: string): Promise<ImportResult> {
  const who = await requireViewer();
  const emailIds = appConfig.fields.filter((f) => f.type === "email").map((f) => f.id);
  const phoneIds = appConfig.fields.filter((f) => f.type === "phone").map((f) => f.id);
  const keysOf = (data: Record<string, string>) => [
    ...emailIds.map((id) => (data[id] ? `e:${data[id].toLowerCase()}` : "")),
    ...phoneIds.map((id) => (phoneKey(data[id]).length >= 6 ? `p:${phoneKey(data[id])}` : "")),
  ].filter(Boolean);

  const seen = new Set<string>();
  if (emailIds.length || phoneIds.length) {
    for (const r of await query<{ data: Record<string, unknown> }>("select data from contacts")) {
      const data: Record<string, string> = {};
      for (const [k, v] of Object.entries(r.data ?? {})) data[k] = String(v ?? "");
      for (const k of keysOf(data)) seen.add(k);
    }
  }

  const fresh: { name: string; data: Record<string, string> }[] = [];
  let duplicates = 0;
  let noName = 0;
  for (const row of rows.slice(0, MAX_ROWS)) {
    const name = String(row?.name ?? "").trim().slice(0, 200);
    if (!name) {
      noName++;
      continue;
    }
    const data = cleanData(row.data ?? {});
    const keys = keysOf(data);
    if (keys.some((k) => seen.has(k))) {
      duplicates++;
      continue;
    }
    keys.forEach((k) => seen.add(k));
    fresh.push({ name, data });
  }

  if (fresh.length) {
    // One statement: the clients and their history lines go in together or not at all, so a batch the
    // dialog sends again after an error never leaves half of itself behind.
    await query(
      `with added as (
         insert into contacts (name, data) select x.name, x.data from jsonb_to_recordset($1::jsonb) as x(name text, data jsonb) returning id
       )
       insert into activity (contact_id, kind, text, author) select id, 'created', $2, $3 from added`,
      [JSON.stringify(fresh), t("Imported from {file}", { file: String(fileName).slice(0, 120) }), who?.email ?? null],
    );
    revalidatePath("/contacts");
  }
  return { added: fresh.length, duplicates, noName };
}
