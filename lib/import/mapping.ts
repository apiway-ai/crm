/** Which column of the file goes where — guessed from the header, changed by the person. */
import type { ConfigField } from "@/lib/app-config";

export const SKIP = "";
export const NAME = "__name";

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const NAME_WORDS = ["name", "full name", "first name", "last name", "surname", "contact", "client", "customer", "имя", "фио", "фамилия", "клиент", "контакт"];
const TYPE_WORDS: Record<string, string[]> = {
  email: ["email", "e mail", "mail", "почта", "эл почта"],
  phone: ["phone", "tel", "telephone", "mobile", "cell", "телефон", "тел", "мобильный"],
  url: ["website", "site", "url", "сайт"],
};

export function guessTarget(header: string, fields: ConfigField[]): string {
  const h = norm(header);
  if (!h) return SKIP;
  const exact = fields.find((f) => norm(f.label) === h || norm(f.id) === h);
  if (exact) return exact.id;
  for (const f of fields) if ((TYPE_WORDS[f.type] ?? []).some((w) => h === w || h.includes(w))) return f.id;
  if (NAME_WORDS.some((w) => h === w || h.endsWith(" " + w) || h.startsWith(w + " "))) return NAME;
  const partial = fields.find((f) => norm(f.label).length > 3 && (h.includes(norm(f.label)) || norm(f.label).includes(h)));
  return partial ? partial.id : SKIP;
}

export type ImportRow = { name: string; data: Record<string, string> };

/** Rows of the file → clients. Several columns on one target are joined ("First name" + "Last name"). */
export function applyMapping(rows: string[][], targets: string[]): ImportRow[] {
  return rows.map((r) => {
    const parts: Record<string, string[]> = {};
    targets.forEach((target, i) => {
      const v = r[i]?.trim();
      if (target && v) (parts[target] ??= []).push(v);
    });
    const data: Record<string, string> = {};
    for (const [k, v] of Object.entries(parts)) if (k !== NAME) data[k] = v.join(" ");
    return { name: (parts[NAME] ?? []).join(" "), data };
  });
}
