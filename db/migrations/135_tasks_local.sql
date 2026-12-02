-- Tasks kept in this app's own database. Used only when the app is not connected to Apiway
-- (no APIWAY_APP_TOKEN: a bare `npm run dev` or a copy hosted elsewhere); connected, tasks live in the owner's Apiway calendar instead. Only adds; safe to re-run.
create table if not exists tasks (
  id bigserial primary key,
  title text not null,
  notes text not null default '',
  due_at timestamptz,
  done boolean not null default false,
  contact_id bigint references contacts(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists tasks_open_idx on tasks (done, due_at);
