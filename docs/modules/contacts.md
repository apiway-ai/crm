# Contacts — the client base

The list of clients (the brief names them: clients, patients, students…) and each client's card.
Every other CRM module builds on it.

## Routes
- `/contacts` — the list: a real table, search over the name and every field value (`?q=`), filters by
  each select field (`?f_<field id>=`) and, in team mode, by the responsible person (`?resp=`). Columns:
  the name + up to three fields from `appConfig.fields` (notes are left out). "Add" opens the pop-up.
  Select rows with the checkbox or by pulling a box across the page with the mouse; one bar at the
  bottom acts on them (delete, set the responsible person). A click on the empty page or Escape clears.
  Shows the newest 500; search finds the rest.
- `/contacts/[id]` — the client's card (an unknown or deleted id shows "was deleted" with the way back): details (Edit opens the pop-up, Delete is inside it), then the
  sections other modules add (slot `contact-card`).

## Tables (`db/migrations/110_contacts.sql`)
- `contacts` — `name`, `data jsonb` (field id → value, as text), `responsible` (= `app_users.id`),
  `position` (free for a hand-made order; the list sorts by `created_at`), `is_example`.
- `activity` — one line of a client's history: `kind` = created | stage | won | lost | note | form | task,
  `text` (already in the app's language), `author`, `deal_id`. Any module writes it with
  `logActivity()` from `lib/contacts/store.ts`; the history module shows it.

## Slots this module offers
- `contact-card` — sections of the client's card, props `{ contactId: string }`.
- `contacts-actions` — buttons left of "Add" on the list (no props).
A module declares what it puts there in its `module.json` → `slots`; Apiway writes `lib/slots.generated.tsx`.

## For other modules
- `lib/contacts/model.ts` (browser-safe): `Contact`, `iso()`, `dayText()`, `whenText()`, `cleanData()`,
  `firstFieldOfType()`, `phoneKey()`, `isTeam`, people helpers.
- `lib/contacts/store.ts` (server): `listContacts`, `getContact`, `contactOptions`, `logActivity`.
- `requireViewer()` from the starter's `lib/viewer.ts` (server) — every action here calls it first; so
  must yours. Next lets any page, the open `/public/*` ones included, call any action by its id.
- `components/contacts/`: `ContactDialog` + `FieldInput` (a field drawn by its type), `Checkbox`,
  `Portal` (a pop-up opened from the header button must render into `<body>`), `use-marquee.ts`
  (box selection), `use-reader-zone.ts` (dates in the reader's time zone without a hydration mismatch).

## Extend
A new field is a line in `app.config.ts` — the list, the pop-up, the card and search pick it up.
A new bulk action goes into `SelectionBar.tsx`. Keep the table a `<table>`; hide secondary columns on a phone.
