/**
 * What the client base offers the owner's other Apiway apps (lib/public-api.ts): the clients as a
 * resource, "a client was added" as an event, and "create a client" as an action another app's
 * event can trigger (a lead from a bot becomes a client here). No `requireViewer()`: these run for a
 * verified call from another of the owner's apps, not for a signed-in person.
 */
import { appConfig } from "@/app.config";
import { one, query } from "@/lib/db";
import { registerAction, registerEvent, registerResource, type ApiField } from "@/lib/public-api";

import { cleanData } from "./model";
import { getContact, listContacts, logActivity } from "./store";

/** The name plus the client fields this app keeps (from the brief) — nothing else is stored. */
const FIELDS: ApiField[] = [
  { name: "name", label: appConfig.clientNoun.one },
  ...appConfig.fields.map((f): ApiField => ({ name: f.id, label: f.label, type: f.type === "email" ? "email" : f.type === "phone" ? "phone" : f.type === "number" ? "number" : f.type === "date" ? "date" : "text" })),
];

/** Adds a client from outside; the app's own fields go to `data`. Returns the new id. */
export async function addContactFromApp(input: Record<string, unknown>, source: string): Promise<string> {
  const name = String(input.name ?? input.email ?? input.phone ?? "").trim().slice(0, 200);
  if (!name) throw new Error("name is required");
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(input)) if (k !== "name" && v !== null && v !== undefined && v !== "") data[k] = String(v).slice(0, 2000);
  const row = await one<{ id: string }>("insert into contacts (name, data) values ($1, $2::jsonb) returning id::text as id", [name, JSON.stringify(cleanData(data))]);
  await logActivity({ contactId: row!.id, kind: "created", text: `From ${source}` });
  return row!.id;
}

registerResource({
  name: "contacts",
  label: "Clients",
  fields: FIELDS,
  list: async (q) => (await listContacts({ q: q.get("q") ?? undefined })).rows,
  get: (id) => (/^\d+$/.test(id) ? getContact(id) : Promise.resolve(null)),
  create: async (body) => getContact(await addContactFromApp(body, "another app")),
  update: async (id, body) => {
    if (!/^\d+$/.test(id)) return null;
    const c = await getContact(id);
    if (!c) return null;
    const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 200) : c.name;
    const data = { ...c.data };
    for (const [k, v] of Object.entries(body)) if (k !== "name" && v !== undefined) data[k] = String(v ?? "");
    await query("update contacts set name = $2, data = $3::jsonb, updated_at = now() where id = $1", [id, name, JSON.stringify(cleanData(data))]);
    return getContact(id);
  },
});

registerEvent({ name: "contact.created", label: "A client was added", fields: FIELDS });

registerAction({
  name: "create-contact",
  label: "Add a client",
  fields: FIELDS,
  run: async (input, from) => {
    await addContactFromApp(input, from.app);
  },
});
