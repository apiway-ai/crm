# Deals — the pipeline board

Deals (the brief names them: deals, appointments, orders…) on a board. This is the CRM's home page.

## Routes
- `/deals` — columns = `appConfig.stages` + Won + Lost. Each column shows how many deals and the sum of
  their amounts. Drag a card inside a column or to another one: the side of the target card you release
  on decides before/after (`moveIdNextTo`), and only the moved card gets a new `position` (the midpoint
  between its neighbours). The board moves at once and the server catches up; a failed save puts it back.
  A drop on Lost asks for the reason. A card opens its pop-up (title, client, amount, stage, responsible,
  delete). On a phone the columns scroll sideways; the stage is changed in the pop-up.

## Table (`db/migrations/120_deals.sql`)
`deals` — `title`, `contact_id` (→ contacts, set null on delete), `amount numeric`, `stage` (a stage id
s1…sN, or `won` / `lost`), `position`, `responsible`, `lost_reason`, `won_at`, `lost_at`, `is_example`.
A deal without `position` sorts by its id. A stage the brief no longer has shows in the first column.

## History
Every stage change writes a line to `activity` (kind `stage`, `won` or `lost`) for the deal's client.

## Slot
`contact-card` → `ContactDeals`: the client's deals with their stage, and "Add" with the client filled in.

## Extend
Server actions are in `lib/deals/actions.ts` (each starts with `requireViewer()`); the column list is
`boardColumns()` in `lib/deals/model.ts`. Lost reasons offered: `LOST_REASONS`.
