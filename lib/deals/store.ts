/** Deals — reading from the database. Server only. */
import { query } from "@/lib/db";
import { iso } from "@/lib/contacts/model";

import type { Deal } from "./model";

type Row = {
  id: string;
  title: string;
  contact_id: string | null;
  contact_name: string | null;
  amount: number;
  stage: string;
  position: number;
  responsible: string | null;
  lost_reason: string | null;
  is_example: boolean;
  created_at: unknown;
};

// A row without a position (examples written by hand) sorts by its id — never "nowhere".
const SELECT = `select d.id::text as id, d.title, d.contact_id::text as contact_id, c.name as contact_name,
  d.amount::float8 as amount, d.stage, coalesce(d.position, d.id::float8) as position, d.responsible,
  d.lost_reason, d.is_example, d.created_at
  from deals d left join contacts c on c.id = d.contact_id`;

function toDeal(r: Row): Deal {
  return {
    id: r.id,
    title: r.title,
    contactId: r.contact_id,
    contactName: r.contact_name,
    amount: Number(r.amount) || 0,
    stage: r.stage,
    position: Number(r.position) || 0,
    responsible: r.responsible,
    lostReason: r.lost_reason,
    isExample: !!r.is_example,
    createdAt: iso(r.created_at),
  };
}

export async function listDeals(): Promise<Deal[]> {
  return (await query<Row>(`${SELECT} order by coalesce(d.position, d.id::float8), d.id desc limit 3000`)).map(toDeal);
}

export async function dealsForContact(contactId: string): Promise<Deal[]> {
  if (!/^\d+$/.test(contactId)) return [];
  return (await query<Row>(`${SELECT} where d.contact_id = $1 order by d.created_at desc`, [contactId])).map(toDeal);
}
