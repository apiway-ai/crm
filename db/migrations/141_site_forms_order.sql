-- The order of the form cards on /forms, set by dragging. Forms without a position (older ones,
-- examples) come first, by when they were made. Only adds; safe to re-run.
alter table forms add column if not exists position double precision;
