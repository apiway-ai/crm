/**
 * Contacts — shapes and helpers safe for both the server and the browser (no database here).
 * A client's own fields live in `data` keyed by the field ids of `appConfig.fields`.
 */
import { appConfig } from "@/app.config";
import type { ConfigField } from "@/lib/app-config";

export type ContactData = Record<string, string>;

export type Contact = {
  id: string;
  name: string;
  data: ContactData;
  responsible: string | null;
  isExample: boolean;
  createdAt: string;
};

export type Person = { id: string; email: string };

export type ContactDraft = { name: string; data: ContactData; responsible: string | null };

export const isTeam = appConfig.team === "team";

/** The columns of the client list besides the name: the first three fields that fit a cell. */
export function listColumns(fields: ConfigField[] = appConfig.fields): ConfigField[] {
  return fields.filter((f) => f.id !== "notes").slice(0, 3);
}

/** Fields that can filter the list: every select field (e.g. "Where they came from"). */
export function filterFields(fields: ConfigField[] = appConfig.fields): ConfigField[] {
  return fields.filter((f) => f.type === "select" && (f.options?.length ?? 0) > 0);
}

/** First field of a type — the email to find letters by, the phone to find duplicates by. */
export function firstFieldOfType(type: ConfigField["type"], fields: ConfigField[] = appConfig.fields): ConfigField | null {
  return fields.find((f) => f.type === type) ?? null;
}

/** A timestamp from pg (Date) or PGlite/JSON (string) as ISO — the one shape props carry. */
export function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) {
    const d = new Date(value.includes("T") ? value : value.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
    return Number.isNaN(d.getTime()) ? value : d.toISOString();
  }
  return "";
}

/** Only the config's fields, trimmed; empty values are dropped so `data` stays small. */
export function cleanData(data: Record<string, unknown>, fields: ConfigField[] = appConfig.fields): ContactData {
  const out: ContactData = {};
  for (const f of fields) {
    const raw = data[f.id];
    const v = typeof raw === "string" ? raw.trim() : raw === undefined || raw === null ? "" : String(raw).trim();
    if (!v) continue;
    out[f.id] = f.type === "email" ? v.toLowerCase() : v;
  }
  return out;
}

export function personName(email: string | null | undefined): string {
  if (!email) return "";
  return email.split("@")[0] || email;
}

export function initials(email: string | null | undefined): string {
  const name = personName(email).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const parts = name.split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function personById(people: Person[], id: string | null | undefined): Person | null {
  return id ? (people.find((p) => p.id === id) ?? null) : null;
}

/** Digits only, for comparing phones written in different ways. */
export function phoneKey(value: string | undefined): string {
  return (value ?? "").replace(/\D+/g, "");
}

/** A date-only value ("2026-09-26", a birthday) — the same day for every reader, whatever their zone. */
export function dayText(value: string): string {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(appConfig.locale || "en", { dateStyle: "medium", timeZone: "UTC" }).format(d);
}

/** A moment, in the reader's zone (`zone` from useReaderZone — "UTC" until the page is on screen). */
export function whenText(value: string, zone: string | undefined, withTime = false): string {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return "";
  const opts: Intl.DateTimeFormatOptions = withTime ? { dateStyle: "medium", timeStyle: "short", timeZone: zone } : { dateStyle: "medium", timeZone: zone };
  return new Intl.DateTimeFormat(appConfig.locale || "en", opts).format(d);
}
