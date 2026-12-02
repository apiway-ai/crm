/**
 * Contacts — reading from the database. Server only (imports lib/db). Other modules read clients
 * through here (they all require the contacts module), never with their own SQL on `contacts`.
 */
import { one, query } from "@/lib/db";
import { viewer } from "@/lib/viewer";

import { iso, type Contact } from "./model";

type Row = { id: string; name: string; data: unknown; responsible: string | null; is_example: boolean; created_at: unknown; total?: number };

const COLUMNS = "id::text as id, name, data, responsible, is_example, created_at";

function toContact(r: Row): Contact {
  const data = r.data && typeof r.data === "object" && !Array.isArray(r.data) ? (r.data as Record<string, unknown>) : {};
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) if (v !== null && v !== undefined && v !== "") clean[k] = String(v);
  return { id: r.id, name: r.name, data: clean, responsible: r.responsible, isExample: !!r.is_example, createdAt: iso(r.created_at) };
}

export const LIST_LIMIT = 500;

export type ContactFilter = { q?: string; responsible?: string; fields?: Record<string, string> };

/** The client list: newest first, searched over the name and every field value. */
export async function listContacts(filter: ContactFilter = {}): Promise<{ rows: Contact[]; total: number }> {
  const rows = await query<Row>(
    `select ${COLUMNS}, count(*) over()::int as total
       from contacts
      where ($1::text = '' or strpos(lower(name), lower($1)) > 0
             or exists (select 1 from jsonb_each_text(data) e where strpos(lower(e.value), lower($1)) > 0))
        and ($2::text = '' or responsible = $2)
        and data @> $3::jsonb
      order by created_at desc, id desc
      limit ${LIST_LIMIT}`,
    [filter.q?.trim() ?? "", filter.responsible ?? "", JSON.stringify(filter.fields ?? {})],
  );
  return { rows: rows.map(toContact), total: rows[0]?.total ?? 0 };
}

export async function getContact(id: string): Promise<Contact | null> {
  if (!/^\d+$/.test(id)) return null;
  const row = await one<Row>(`select ${COLUMNS} from contacts where id = $1`, [id]);
  return row ? toContact(row) : null;
}

/** Id and name of every client, for pickers (a deal's client, a task's client). */
export async function contactOptions(): Promise<{ id: string; name: string }[]> {
  return query<{ id: string; name: string }>("select id::text as id, name from contacts order by name limit 2000");
}

export type ActivityKind = "created" | "stage" | "won" | "lost" | "note" | "form" | "task";

/**
 * One line in a client's history. `text` is written in the app's language at the moment it
 * happens (the app speaks one language), so the history module can show it as is.
 */
export async function logActivity(input: { contactId: string | null; dealId?: string | null; kind: ActivityKind; text: string; author?: string | null }): Promise<void> {
  if (!input.contactId) return;
  const author = input.author !== undefined ? input.author : ((await viewer())?.email ?? null);
  await query("insert into activity (contact_id, deal_id, kind, text, author) values ($1, $2, $3, $4, $5)", [
    input.contactId,
    input.dealId ?? null,
    input.kind,
    input.text,
    author,
  ]);
}
