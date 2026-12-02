"use server";

/**
 * A message to a client, written by AI through Apiway (`apiway.ai.text`, billed to the owner's Apiway credits).
 * Without Apiway (no APIWAY_APP_TOKEN) the card says so and this is never called.
 */
import { apiway, ApiwayError } from "@/apiway-kit/sdk";
import { appConfig } from "@/app.config";
import { getContact } from "@/lib/contacts/store";
import { requireViewer } from "@/lib/viewer";

export type DraftResult = { ok: true; text: string } | { ok: false; message: string };

export async function draftMessage(contactId: string, goal: string): Promise<DraftResult> {
  await requireViewer();
  const contact = await getContact(contactId);
  const what = goal.trim().slice(0, 500);
  if (!contact || !what) return { ok: false, message: "Say what the message is about." };
  const facts = Object.entries(contact.data)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  const prompt = [
    `Write a short, warm message from a small business to its ${appConfig.clientNoun.one.toLowerCase()} ${contact.name}.`,
    `What it is about: ${what}`,
    facts ? `What we know about them:\n${facts}` : "",
    `Language: ${appConfig.locale}. Plain text, no subject line, at most 80 words. Never invent prices, dates or facts.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  try {
    return { ok: true, text: (await apiway.ai.text({ prompt, maxTokens: 400, label: "client-message" })).trim() };
  } catch (e) {
    return { ok: false, message: e instanceof ApiwayError ? e.message : "AI is not reachable right now." };
  }
}
