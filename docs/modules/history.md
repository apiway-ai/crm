# History and notes

A timeline in the client's card: what happened with this client, newest first, grouped by day.

## Slot
`contact-card` → `ContactHistory` (full width). It merges:
- `activity` rows (from the contacts module): added, stage changes, won/lost with the reason, form
  requests, tasks created and done;
- notes (`notes` table) — a composer on top (⌘/Ctrl+Enter sends); a note opens in a pop-up to edit or delete;
- emails with the client, when Apiway Mail is allowed (SDK scope `mail.threads`) and the client has a
  value in an email-type field: subject, date, sender and "Open in Mail". Never the letters themselves.
  When the brief asked for mail but Apiway is not reachable (e.g. `npm run dev`), one quiet line says so.

## Table (`db/migrations/130_history.sql`)
`notes` — `contact_id` (→ contacts, cascade), `text`, `author`, `is_example`.

## Extend
A new kind of event: write it with `logActivity({ contactId, kind, text })` and add its label and icon in
`lib/history/model.ts` / `HistoryTimeline.tsx`.
