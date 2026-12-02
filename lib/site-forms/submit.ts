/**
 * A visitor sends a form (open path — no sign-in). Becomes a client, a deal in the first stage and
 * a line in the client's history; the owner gets a Telegram message when Apiway can send one.
 * Server only. Called by the plain-HTML form post in app/public/forms/[id]/send/route.ts.
 */
import { revalidatePath } from "next/cache";

import { apiway } from "@/apiway-kit/sdk";
import { appConfig } from "@/app.config";
import type { ConfigField } from "@/lib/app-config";
import { publishedUrl } from "@/lib/app-url";
import { one, query } from "@/lib/db";
import { cleanData, firstFieldOfType, phoneKey, type ContactData } from "@/lib/contacts/model";
import { logActivity } from "@/lib/contacts/store";

import { formFields } from "./model";
import { allowRequest } from "./rate-limit";
import { getForm } from "./store";
import { t } from "./t";

export type SubmitOutcome = "sent" | "gone" | "limit" | "invalid";

/**
 * A client who already wrote to the same email or phone (digits only, 6 or more) — someone sending the
 * form twice stays one client with two requests. Example rows are left out: they go at publish.
 */
async function existingContact(data: ContactData, fields: ConfigField[]): Promise<string | null> {
  const params: string[] = [];
  const match: string[] = [];
  for (const f of fields) {
    const v = data[f.id];
    if (!v) continue;
    if (f.type === "email") {
      params.push(f.id, v.toLowerCase());
      match.push(`lower(data->>$${params.length - 1}) = $${params.length}`);
    } else if (f.type === "phone" && phoneKey(v).length >= 6) {
      params.push(f.id, phoneKey(v));
      match.push(`regexp_replace(coalesce(data->>$${params.length - 1}, ''), '[^0-9]', '', 'g') = $${params.length}`);
    }
  }
  if (!match.length) return null;
  const row = await one<{ id: string }>(`select id::text as id from contacts where not is_example and (${match.join(" or ")}) order by id limit 1`, params);
  return row?.id ?? null;
}

export async function submitForm(formId: string, data: FormData, ip: string): Promise<SubmitOutcome> {
  const form = await getForm(formId);
  if (!form) return "gone";
  // A bot fills every field it sees, including the one people never see: pretend it worked.
  if (String(data.get("website") ?? "").trim()) return "sent";
  if (!allowRequest(ip, form.id)) return "limit";

  const name = String(data.get("name") ?? "").trim().slice(0, 200);
  if (!name) return "invalid";
  const raw: Record<string, string> = {};
  for (const f of formFields(form)) {
    const v = String(data.get(`f_${f.id}`) ?? "").trim().slice(0, 500);
    if (f.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "invalid";
    if (f.type === "select" && v && !(f.options ?? []).includes(v)) continue;
    raw[f.id] = v;
  }

  const contactData = cleanData(raw, formFields(form));
  let contactId = await existingContact(contactData, formFields(form));
  if (contactId) {
    // What they sent fills the gaps; what is already on the card stays.
    await query("update contacts set data = $2::jsonb || data, updated_at = now() where id = $1::bigint", [contactId, JSON.stringify(contactData)]);
  } else {
    const contact = await one<{ id: string }>("insert into contacts (name, data) values ($1, $2::jsonb) returning id::text as id", [name, JSON.stringify(contactData)]);
    contactId = contact!.id;
  }
  await query(
    `insert into deals (title, contact_id, stage, position)
     values ($1, $2, $3, (select coalesce(min(coalesce(position, id::float8)), 1) - 1 from deals where stage = $3))`,
    [name, contactId, appConfig.stages[0]?.id ?? "s1"],
  );
  await logActivity({ contactId, kind: "form", text: form.name, author: null });

  // The request also lands in the app's Leads in App Factory — Apiway tells the owner in Telegram and,
  // when set, adds it to their Google Sheet. Only when that fails, the owner is told directly.
  const lead = await apiway
    .leads.create({ form: form.name, name, fields: { name, ...Object.fromEntries(formFields(form).map((f) => [f.label || f.id, contactData[f.id] ?? ""]).filter(([, v]) => v)) } })
    .then(() => true, () => false);
  if (!lead && (await apiway.available("notify"))) {
    const phone = firstFieldOfType("phone");
    const email = firstFieldOfType("email");
    const reach = [phone && contactData[phone.id], email && contactData[email.id]].filter(Boolean).join(", ");
    const base = publishedUrl();
    await apiway
      .notify({ title: t("New request"), text: reach ? `${name}, ${reach}` : name, url: base ? `${base}/contacts/${contactId}` : undefined })
      .catch(() => null); // a failed notification must never lose the request
  }

  revalidatePath("/contacts");
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath("/deals");
  return "sent";
}
