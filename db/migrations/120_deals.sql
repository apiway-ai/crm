-- Deals (the brief names them: deals, appointments, orders…) on the pipeline board.
-- stage = an id from appConfig.stages (s1…sN), or 'won' / 'lost'. Only adds; safe to re-run.
create table if not exists deals (
  id bigserial primary key,
  title text not null,
  contact_id bigint references contacts(id) on delete set null,
  amount numeric not null default 0,
  stage text not null default 's1',
  position double precision,
  responsible text,
  lost_reason text,
  won_at timestamptz,
  lost_at timestamptz,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table deals add column if not exists contact_id bigint references contacts(id) on delete set null;
alter table deals add column if not exists amount numeric not null default 0;
alter table deals add column if not exists stage text not null default 's1';
alter table deals add column if not exists position double precision;
alter table deals add column if not exists responsible text;
alter table deals add column if not exists lost_reason text;
alter table deals add column if not exists won_at timestamptz;
alter table deals add column if not exists lost_at timestamptz;
alter table deals add column if not exists is_example boolean not null default false;
alter table deals add column if not exists created_at timestamptz not null default now();
alter table deals add column if not exists updated_at timestamptz not null default now();
create index if not exists deals_stage_idx on deals (stage, position);
create index if not exists deals_contact_idx on deals (contact_id);
