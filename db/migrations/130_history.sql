-- Notes on a client, shown in their history next to the activity log (table `activity`, from the
-- contacts module) and the emails with them. Only adds; safe to re-run.
create table if not exists notes (
  id bigserial primary key,
  contact_id bigint references contacts(id) on delete cascade,
  text text not null,
  author text,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
alter table notes add column if not exists author text;
alter table notes add column if not exists is_example boolean not null default false;
create index if not exists notes_contact_idx on notes (contact_id, created_at desc);
