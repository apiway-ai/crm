/**
 * Two limits on the open form post, both in memory, per server:
 *  - at most 10 requests per visitor address in 10 minutes — against one bored bot;
 *  - at most 60 requests per form in 10 minutes — so a bot that makes up a new address for every
 *    request still cannot bury the owner in fake clients and Telegram messages.
 * ponytail: resets on restart and is per-process — move it to the database if the app ever runs on
 * several servers.
 */
const WINDOW_MS = 10 * 60_000;
export const PER_ADDRESS = 10;
export const PER_FORM = 60;

const g = globalThis as unknown as { __formHits?: Map<string, number[]> };

function allow(key: string, limit: number, now: number): boolean {
  const hits = (g.__formHits ??= new Map<string, number[]>());
  const recent = (hits.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, list] of hits) if (!list.some((at) => now - at < WINDOW_MS)) hits.delete(k);
  return true;
}

/** The address is checked first, so one noisy visitor does not use up the form's allowance. */
export function allowRequest(ip: string, formId: string, now = Date.now()): boolean {
  return allow(`ip:${ip}`, PER_ADDRESS, now) && allow(`form:${formId}`, PER_FORM, now);
}

/** Our own proxies (the docker network, nginx on the same machine) — never a visitor. */
const PRIVATE = /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd][0-9a-f]{2}:|fe80:|::ffff:(10|127|192\.168)\.)/i;

/**
 * The visitor's address. The first X-Forwarded-For entry is whatever the visitor wrote, so it is never
 * used. Behind Cloudflare, CF-Connecting-IP is set by Cloudflare itself; otherwise each proxy APPENDS
 * the address it saw, so the entry nearest the end that is not one of our own private hops is the
 * address that reached our edge. All hops private = a laptop with no edge in front: one bucket.
 * ponytail: someone who skips Cloudflare and writes CF-Connecting-IP by hand only gets a fresh
 * per-address allowance — the per-form cap above still holds.
 */
export function visitorAddress(h: Headers): string {
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const hops = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  for (let i = hops.length - 1; i >= 0; i--) if (!PRIVATE.test(hops[i])) return hops[i];
  return h.get("x-real-ip")?.trim() || hops.at(-1) || "unknown";
}
