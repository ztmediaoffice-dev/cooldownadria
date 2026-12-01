-- Prodajni panel (/admin). Zasebna shema: Supabase Data API izlaže samo "public",
-- a RLS bez pravila dodatno zatvara tablice za sve osim vlasnika baze.
create schema if not exists prodaja;

create table if not exists prodaja.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  password_hash text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists prodaja.tokens (
  token_hash text primary key,
  user_id uuid not null references prodaja.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);
create table if not exists prodaja.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references prodaja.users(id) on delete cascade,
  code_hash text not null,
  tries int not null default 0,
  expires_at timestamptz not null
);
create table if not exists prodaja.sessions (
  token_hash text primary key,
  user_id uuid not null references prodaja.users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists prodaja.devices (
  token_hash text primary key,
  user_id uuid not null references prodaja.users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists prodaja.attempts (
  key text not null,
  at timestamptz not null default now()
);
create index if not exists attempts_key on prodaja.attempts (key, at);

create table if not exists prodaja.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  email text not null default '',
  org text not null default '',
  city text not null default '',
  channel text not null default 'Za razjasniti',
  area text not null default '',
  about text not null default '',
  via text not null default '',
  role text not null default '',
  tone text not null default 'ti' check (tone in ('ti', 'vi')),
  round int not null default 3 check (round between 0 and 5), -- 0 = čeka potvrdu proizvođača
  sort int not null default 1000,
  stage text not null default 'novo',
  next_step text not null default '',
  due date,
  reason text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists prodaja.events (
  id bigint generated always as identity primary key,
  contact_id uuid not null references prodaja.contacts(id) on delete cascade,
  user_id uuid references prodaja.users(id) on delete set null,
  type text not null,
  prev jsonb,
  at timestamptz not null default now()
);
create index if not exists events_contact on prodaja.events (contact_id, id desc);

create table if not exists prodaja.inquiries (
  id uuid primary key default gen_random_uuid(),
  mode text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  done_at timestamptz,
  contact_id uuid references prodaja.contacts(id) on delete set null
);
create index if not exists inquiries_open on prodaja.inquiries (done_at, created_at desc);

create table if not exists prodaja.snapshots (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  data jsonb not null
);

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'prodaja' loop
    execute format('alter table prodaja.%I enable row level security', t);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema prodaja from anon, authenticated';
    execute 'revoke all on all tables in schema prodaja from anon, authenticated';
  end if;
end $$;
