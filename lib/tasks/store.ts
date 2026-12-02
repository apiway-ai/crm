/**
 * Where tasks are kept. With Apiway's key (`apiway.connected()`) they live in the owner's Apiway calendar — the
 * owner allows that once (scope `tasks`); until then `inApiway && !allowed` and the pages say so. Without the key
 * (a bare `npm run dev`, a copy hosted elsewhere) in the app's own `tasks` table (db/migrations/135_tasks_local.sql).
 * Both sides have the same shape, so pages and actions do not care which one is used.
 */
import { apiway, type ApiwayTask, type ContactRef } from "@/apiway-kit/sdk";
import { query } from "@/lib/db";

type Create = { title: string; notes?: string; dueAt?: string | null; contact?: ContactRef | null; contactUrl?: string };
type Patch = { title?: string; notes?: string; dueAt?: string | null; done?: boolean };

export type TaskStore = {
  /** True when tasks go to the Apiway calendar. */
  inApiway: boolean;
  /** False only when the app runs with Apiway but the owner has not allowed tasks yet. */
  allowed: boolean;
  list(opts?: { contactId?: string }): Promise<ApiwayTask[]>;
  create(input: Create): Promise<void>;
  update(id: string, patch: Patch): Promise<void>;
  remove(id: string): Promise<void>;
};

type Row = { id: string; title: string; notes: string; due_at: string | Date | null; done: boolean; contact_id: string | null; contact_name: string | null };

const iso = (v: string | Date | null) => (v ? new Date(v).toISOString() : null);

const local: TaskStore = {
  inApiway: false,
  allowed: true,
  async list(opts = {}) {
    const rows = await query<Row>(
      `select t.id::text, t.title, t.notes, t.due_at, t.done, t.contact_id::text, c.name as contact_name
         from tasks t left join contacts c on c.id = t.contact_id
        where not t.done and ($1::bigint is null or t.contact_id = $1::bigint)
        order by t.due_at nulls last, t.id`,
      [opts.contactId ?? null],
    );
    return rows.map((r) => ({ id: r.id, title: r.title, notes: r.notes, dueAt: iso(r.due_at), done: r.done, contactId: r.contact_id, contactName: r.contact_name, openUrl: "" }));
  },
  async create(input) {
    await query("insert into tasks (title, notes, due_at, contact_id) values ($1, $2, $3, $4)", [input.title, input.notes ?? "", input.dueAt ?? null, input.contact?.id ?? null]);
  },
  async update(id, patch) {
    await query(
      `update tasks set title = coalesce($2, title), notes = coalesce($3, notes),
              due_at = case when $4 then $5::timestamptz else due_at end, done = coalesce($6, done)
        where id = $1`,
      [id, patch.title ?? null, patch.notes ?? null, patch.dueAt !== undefined, patch.dueAt ?? null, patch.done ?? null],
    );
  },
  async remove(id) {
    await query("delete from tasks where id = $1", [id]);
  },
};

function remote(allowed: boolean): TaskStore {
  return {
    inApiway: true,
    allowed,
    list: (opts = {}) => apiway.tasks.list(opts),
    create: async (input) => void (await apiway.tasks.create(input)),
    update: async (id, patch) => void (await apiway.tasks.update(id, patch)),
    remove: (id) => apiway.tasks.remove(id),
  };
}

export async function taskStore(): Promise<TaskStore> {
  return apiway.connected() ? remote(await apiway.available("tasks")) : local;
}
