create table if not exists inbox.sync_state(
  id boolean primary key default true check(id), synced_at timestamptz not null
);
