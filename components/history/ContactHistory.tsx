import { apiway } from "@/apiway-kit/sdk";
import { appConfig } from "@/app.config";
import { query } from "@/lib/db";
import { firstFieldOfType, iso } from "@/lib/contacts/model";
import { getContact } from "@/lib/contacts/store";
import type { HistoryItem, HistoryKind } from "@/lib/history/model";
import { t } from "@/lib/history/t";

import { HistoryTimeline } from "./HistoryTimeline";

type ActivityRow = { id: string; kind: string; text: string; author: string | null; is_example: boolean; created_at: unknown };
type NoteRow = { id: string; text: string; author: string | null; is_example: boolean; created_at: unknown };

const KINDS = new Set<HistoryKind>(["created", "stage", "won", "lost", "note", "form", "task"]);

/**
 * A section of the client's card (slot "contact-card"): everything that happened with this client,
 * newest first — the activity log, notes and, when Apiway Mail is allowed, the emails (subjects and
 * dates only, never the letters).
 */
export async function ContactHistory({ contactId }: { contactId: string }) {
  const contact = await getContact(contactId);
  if (!contact) return null;
  const [activity, notes] = await Promise.all([
    query<ActivityRow>("select id::text as id, kind, text, author, is_example, created_at from activity where contact_id = $1 order by created_at desc limit 300", [contactId]),
    query<NoteRow>("select id::text as id, text, author, is_example, created_at from notes where contact_id = $1 order by created_at desc limit 300", [contactId]),
  ]);

  const items: HistoryItem[] = [
    ...activity.map((a) => ({ key: `a${a.id}`, kind: (KINDS.has(a.kind as HistoryKind) ? a.kind : "note") as HistoryKind, at: iso(a.created_at), text: a.text, author: a.author, isExample: a.is_example })),
    ...notes.map((n) => ({ key: `n${n.id}`, kind: "note" as const, at: iso(n.created_at), text: n.text, author: n.author, noteId: n.id, isExample: n.is_example })),
  ];

  // Emails: only when the brief allowed Apiway Mail and the client has an address.
  let mailLine: string | null = null;
  const emailField = firstFieldOfType("email");
  const email = emailField ? contact.data[emailField.id] : undefined;
  if (await apiway.available("mail.threads")) {
    if (email) {
      try {
        for (const th of await apiway.mail.threadsWith(email)) {
          items.push({ key: `m${th.threadId}`, kind: "mail", at: th.lastMessageAt, text: th.subject || t("(no subject)"), author: th.from, url: th.openUrl });
        }
      } catch {
        mailLine = t("Emails could not be loaded right now.");
      }
    }
  } else if (appConfig.features.mail) {
    mailLine = t("Emails with this client appear here when the app runs on Apiway.");
  }

  items.sort((a, b) => (b.at > a.at ? 1 : b.at < a.at ? -1 : 0));
  return <HistoryTimeline contactId={contactId} items={items} mailLine={mailLine} nowIso={new Date().toISOString()} />;
}
