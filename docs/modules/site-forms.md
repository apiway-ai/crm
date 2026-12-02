# Request forms for the website

A form a visitor fills in on the person's website. Each request becomes a client, a deal in the first
stage and a line in the client's history, and a lead in the app's Leads in App Factory
(`apiway.leads.create` — Apiway sends the owner a Telegram message and, when set, a Google Sheet row;
only if that fails the app tells the owner itself through `notify`, when allowed). A visitor whose email or phone (digits only) already belongs to a client
stays that client: the new request adds a deal and a history line, and fills the card's empty fields.

## Routes
- `/forms` — the forms as cards: which fields they ask, the public link and the embed code, each with
  Copy. A card opens its pop-up (name, fields to ask — switches, thank-you text, delete) and can be
  dragged to another place; the order is saved (`position`, `reorderForms`).
- `/public/forms/[id]` — the form itself, open to anyone (everything under `/public` is). `?embed=1`
  drops the page around it for an `<iframe>`.
- `/public/forms/[id]/send` — where the form posts. A plain HTML form post that answers with a redirect
  back to the form (`?sent=1` or `?error=limit|invalid|gone`), so it works without JavaScript.
  Honeypot field `website`, hidden by an inline style so it stays hidden even without CSS (bots fill it;
  the request is dropped but looks sent). At most 10 requests per visitor address and 60 per form in 10
  minutes (in memory, per server — `lib/site-forms/rate-limit.ts`; the address is read from the entries
  our proxies add, never the first X-Forwarded-For entry the visitor controls).

## Table (`db/migrations/140_site_forms.sql`, `141_site_forms_order.sql`)
`forms` — `id` (short random slug, used in the link), `name`, `fields jsonb` (config field ids asked
besides the name), `success_text`, `position` (order of the cards; null = never dragged, sorts first by
creation), `is_example`.

## Why a route, not a server action
The form posts to a route handler. A server action is addressed by an id that changes with every build,
so a visitor who opened the embedded form before an update and sends it after would get an error; a
plain POST keeps working across updates and without JavaScript.

## Env
`APP_URL` — read through `publishedUrl()` (`lib/app-url.ts`) for the link, the embed code and the link in the notification, so they point at the published app even when copied from the preview.
