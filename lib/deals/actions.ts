"use server";

import { revalidatePath } from "next/cache";

import { one, query } from "@/lib/db";
import { money } from "@/lib/i18n";
import { logActivity } from "@/lib/contacts/store";
import { emit } from "@/lib/public-api";
import { requireViewer } from "@/lib/viewer";

import { isKnownStage, LOST, stageName, WON, type DealInput } from "./model";

function checkId(id: string | null | undefined): string | null {
  return id && /^\d+$/.test(id) ? id : null;
}

function checkInput(input: DealInput) {
  const title = String(input.title ?? "").trim().slice(0, 200);
  if (!title) throw new Error("title is required");
  const stage = isKnownStage(input.stage) ? input.stage : "s1";
  const amount = Number.isFinite(Number(input.amount)) ? Math.max(0, Number(input.amount)) : 0;
  const lostReason = stage === LOST ? String(input.lostReason ?? "").trim().slice(0, 300) || null : null;
  const responsible = typeof input.responsible === "string" && input.responsible ? input.responsible.slice(0, 200) : null;
  return { title, stage, amount, lostReason, responsible, contactId: checkId(input.contactId) };
}

/** What a stage change leaves in the client's history. */
async function logStage(deal: { id: string; title: string; contactId: string | null; amount: number }, stage: string, reason: string | null) {
  // The owner's other apps may be listening (lib/public-api.ts) — never blocks the move.
  void emit(stage === WON ? "deal.won" : "deal.moved", { id: deal.id, title: deal.title, amount: deal.amount, stage: stageName(stage) });
  if (stage === WON) return logActivity({ contactId: deal.contactId, dealId: deal.id, kind: "won", text: `${deal.title} · ${money(deal.amount)}` });
  if (stage === LOST) return logActivity({ contactId: deal.contactId, dealId: deal.id, kind: "lost", text: reason ? `${deal.title} · ${reason}` : deal.title });
  return logActivity({ contactId: deal.contactId, dealId: deal.id, kind: "stage", text: `${deal.title} → ${stageName(stage)}` });
}

// Won/lost dates follow the stage: set once when a deal gets there, cleared when it leaves.
const STAGE_DATES = `won_at = case when $2 = '${WON}' then coalesce(won_at, now()) else null end,
  lost_at = case when $2 = '${LOST}' then coalesce(lost_at, now()) else null end`;

function refresh(contactId: string | null) {
  revalidatePath("/deals");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

export async function createDeal(input: DealInput): Promise<string> {
  await requireViewer();
  const d = checkInput(input);
  const row = await one<{ id: string }>(
    `insert into deals (title, contact_id, amount, stage, responsible, lost_reason, position, won_at, lost_at)
     values ($1, $2, $3::numeric, $4, $5, $6,
       (select coalesce(min(coalesce(position, id::float8)), 1) - 1 from deals where stage = $4),
       case when $4 = '${WON}' then now() end, case when $4 = '${LOST}' then now() end)
     returning id::text as id`,
    [d.title, d.contactId, d.amount, d.stage, d.responsible, d.lostReason],
  );
  await logStage({ id: row!.id, title: d.title, contactId: d.contactId, amount: d.amount }, d.stage, d.lostReason);
  refresh(d.contactId);
  return row!.id;
}

export async function updateDeal(id: string, input: DealInput): Promise<void> {
  await requireViewer();
  if (!checkId(id)) throw new Error("bad id");
  const d = checkInput(input);
  const before = await one<{ stage: string; contact_id: string | null }>("select stage, contact_id::text as contact_id from deals where id = $1", [id]);
  if (!before) throw new Error("not found");
  const moved = before.stage !== d.stage;
  await query(
    `update deals set title = $3, contact_id = $4, amount = $5::numeric, stage = $2, responsible = $6, lost_reason = $7,
       position = case when $8 then (select coalesce(min(coalesce(position, id::float8)), 1) - 1 from deals where stage = $2) else position end,
       ${STAGE_DATES}, updated_at = now()
     where id = $1`,
    [id, d.stage, d.title, d.contactId, d.amount, d.responsible, d.lostReason, moved],
  );
  if (moved) await logStage({ id, title: d.title, contactId: d.contactId, amount: d.amount }, d.stage, d.lostReason);
  refresh(d.contactId);
  if (before.contact_id && before.contact_id !== d.contactId) revalidatePath(`/contacts/${before.contact_id}`);
}

/** A drag on the board: new column and/or new place in it. */
export async function moveDeal(id: string, stage: string, position: number, lostReason?: string | null): Promise<void> {
  await requireViewer();
  if (!checkId(id) || !isKnownStage(stage) || !Number.isFinite(position)) throw new Error("bad move");
  const before = await one<{ stage: string; title: string; contact_id: string | null; amount: number; lost_reason: string | null }>(
    "select stage, title, contact_id::text as contact_id, amount::float8 as amount, lost_reason from deals where id = $1",
    [id],
  );
  if (!before) throw new Error("not found");
  const reason = stage === LOST ? String(lostReason ?? before.lost_reason ?? "").trim().slice(0, 300) || null : null;
  await query(`update deals set stage = $2, position = $3, lost_reason = $4, ${STAGE_DATES}, updated_at = now() where id = $1`, [id, stage, position, reason]);
  if (before.stage !== stage) await logStage({ id, title: before.title, contactId: before.contact_id, amount: Number(before.amount) }, stage, reason);
  refresh(before.contact_id);
}

export async function deleteDeal(id: string): Promise<void> {
  await requireViewer();
  if (!checkId(id)) return;
  const row = await one<{ contact_id: string | null }>("delete from deals where id = $1 returning contact_id::text as contact_id", [id]);
  refresh(row?.contact_id ?? null);
}
