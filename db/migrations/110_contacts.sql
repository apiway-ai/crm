-- Clients (the brief names them: clients, patients, students…) and the activity log every module
-- writes to (created, stage changes, won/lost, form requests). Only adds; safe to re-run.
create table if not exists contacts (
  id bigserial primary key,
  name text not null,
  data jsonb not null default '{}',
  responsible text,
  position double precision,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- An app made from an older template may already have a `contacts` table: bring its columns up.
alter table contacts add column if not exists data jsonb not null default '{}';
alter table contacts add column if not exists responsible text;
alter table contacts add column if not exists position double precision;
alter table contacts add column if not exists is_example boolean not null default false;
alter table contacts add column if not exists created_at timestamptz not null default now();
alter table contacts add column if not exists updated_at timestamptz not null default now();
create index if not exists contacts_created_idx on contacts (created_at desc);

create table if not exists activity (
  id bigserial primary key,
  contact_id bigint references contacts(id) on delete cascade,
  deal_id bigint,
  kind text not null,
  text text not null default '',
  author text,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists activity_contact_idx on activity (contact_id, created_at desc);
