-- Request forms for the person's website. A submission becomes a client + a deal in the first
-- stage. `fields` = the config field ids asked besides the name. Only adds; safe to re-run.
create table if not exists forms (
  id text primary key,
  name text not null,
  fields jsonb not null default '[]',
  success_text text not null default '',
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
alter table forms add column if not exists success_text text not null default '';
alter table forms add column if not exists is_example boolean not null default false;
