/** Request forms — reading from the database. Server only. */
import { one, query } from "@/lib/db";

import type { SiteForm } from "./model";

type Row = { id: string; name: string; fields: unknown; success_text: string; is_example: boolean };

function toForm(r: Row): SiteForm {
  const fields = Array.isArray(r.fields) ? r.fields.filter((f): f is string => typeof f === "string") : [];
  return { id: r.id, name: r.name, fields, successText: r.success_text ?? "", isExample: !!r.is_example };
}

export async function listForms(): Promise<SiteForm[]> {
  return (await query<Row>("select id, name, fields, success_text, is_example from forms order by position nulls first, created_at")).map(toForm);
}

export async function getForm(id: string): Promise<SiteForm | null> {
  if (!/^[a-z0-9]{4,32}$/.test(id)) return null;
  const row = await one<Row>("select id, name, fields, success_text, is_example from forms where id = $1", [id]);
  return row ? toForm(row) : null;
}
