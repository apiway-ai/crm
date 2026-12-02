-- Clients brought in from the owner's mail (Apiway Auto-CRM): marked, so "Remove these" takes exactly
-- them and nothing the person added. Only adds; safe to re-run.
alter table contacts add column if not exists from_mail boolean not null default false;
create index if not exists contacts_from_mail_idx on contacts (from_mail) where from_mail;
