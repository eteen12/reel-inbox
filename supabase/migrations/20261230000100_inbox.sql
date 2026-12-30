create schema if not exists inbox;
revoke all on schema inbox from public, anon, authenticated;
create table if not exists inbox.people (
 sender text primary key, joined timestamptz not null default now()
);
create table if not exists inbox.reels (
 id uuid primary key default gen_random_uuid(),
 sender text references inbox.people on delete cascade not null,
 url text not null, received timestamptz not null, processed timestamptz,
 unique(sender,url)
);
create index if not exists reels_by_owner on inbox.reels(sender,received desc);
create table if not exists inbox.clients(id text primary key, metadata jsonb not null);
create table if not exists inbox.sessions(
 digest text primary key, client text not null, sender text references inbox.people on delete cascade,
 kind text not null, expires timestamptz not null
);
create table if not exists inbox.events(digest text primary key, created timestamptz default now());
