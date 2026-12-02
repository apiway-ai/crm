/**
 * What the deals board offers the owner's other Apiway apps (lib/public-api.ts): the deals as a
 * resource and "a deal is won" / "a deal moved" as events — deals/actions.ts emits them.
 */
import { registerEvent, registerResource } from "@/lib/public-api";

import { listDeals } from "./store";

const FIELDS = [
  { name: "title", label: "Deal" },
  { name: "amount", label: "Amount", type: "number" as const },
  { name: "stage", label: "Stage" },
  { name: "contactName", label: "Client" },
];

registerResource({
  name: "deals",
  label: "Deals",
  fields: FIELDS,
  list: async (q) => {
    const stage = q.get("stage");
    return (await listDeals()).filter((d) => !d.isExample && (!stage || d.stage === stage));
  },
  get: async (id) => (await listDeals()).find((d) => d.id === id) ?? null,
});

registerEvent({ name: "deal.won", label: "A deal is won", fields: FIELDS });
registerEvent({ name: "deal.moved", label: "A deal moved to another stage", fields: FIELDS });
