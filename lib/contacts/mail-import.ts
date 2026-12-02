"use server";

/**
 * Start the client base with the people from the owner's mail (owner, 2026-09-27: «CRM сразу с
 * данными, но говори, что данные можно убрать»). The companies Apiway's Auto-CRM found — real two-way
 * conversations only — become clients marked `from_mail`, and "Remove these" deletes exactly those.
 * Needs the owner's yes (SDK scope accounts.read): the first tap asks for it.
 */
import { revalidatePath } from "next/cache";

import { apiway, ApiwayError } from "@/apiway-kit/sdk";
import { one, query } from "@/lib/db";
import { requireOwner } from "@/lib/viewer";

import { logActivity } from "./store";
import { t } from "./t";

export type MailImportResult = { ok: true; added: number } | { ok: false; asked?: boolean; message: string };

export async function importClientsFromMail(): Promise<MailImportResult> {
  await requireOwner();
  try {
    // `available` is cached for a minute: when it says no, `ask` gets the fresh answer (and asks if needed).
    if (!(await apiway.available("accounts.read")) && !(await apiway.ask("accounts.read", t("to start the client list with the people you already write to")))) {
      return { ok: false, asked: true, message: t("Apiway asked you for permission — open this app in App Factory, tap Allow, and press the button again.") };
    }
    const accounts = await apiway.accounts(100);
    let added = 0;
    for (const a of accounts) {
      const person = a.people[0];
      const name = (a.name || person?.name || a.domain).slice(0, 200);
      const exists = await one<{ id: string }>("select id::text as id from contacts where lower(name) = lower($1) limit 1", [name]);
      if (exists) continue;
      const data: Record<string, string> = {};
      if (person?.email) data.email = person.email;
      if (a.domain) data.website = a.domain;
      const row = await one<{ id: string }>("insert into contacts (name, data, from_mail) values ($1, $2::jsonb, true) returning id::text as id", [name, JSON.stringify(data)]);
      if (row) {
        added++;
        await logActivity({ contactId: row.id, kind: "created", text: t("From your mail") });
      }
    }
    revalidatePath("/contacts");
    return { ok: true, added };
  } catch (e) {
    return { ok: false, message: e instanceof ApiwayError ? e.message : t("Apiway is not reachable right now.") };
  }
}

export async function removeClientsFromMail(): Promise<number> {
  await requireOwner();
  const rows = await query<{ id: string }>("delete from contacts where from_mail returning id::text as id");
  revalidatePath("/contacts");
  return rows.length;
}

export async function countClientsFromMail(): Promise<number> {
  return (await one<{ n: number }>("select count(*)::int as n from contacts where from_mail"))?.n ?? 0;
}
