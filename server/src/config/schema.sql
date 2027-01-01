-- Applied automatically the first time the server connects to an empty database.
-- Row level security is on with no policies: only this server (which connects as the table
-- owner) can read or write, never Supabase's public Data API.

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  slug text not null unique,
  description text not null check (char_length(description) between 1 and 400),
  role text not null default 'Full-stack developer' check (char_length(role) <= 60),
  tags text[] not null default '{}',
  year integer not null,
  featured boolean not null default false,
  image text not null default '',
  overview text not null default '' check (char_length(overview) <= 2500),
  challenge text not null default '' check (char_length(challenge) <= 2500),
  approach text not null default '' check (char_length(approach) <= 2500),
  url text not null default '',
  repo text not null default '',
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists experience (
  id uuid primary key default gen_random_uuid(),
  period text not null check (char_length(period) between 1 and 40),
  title text not null check (char_length(title) between 1 and 100),
  org text not null check (char_length(org) between 1 and 60),
  description text not null check (char_length(description) between 1 and 600),
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists skill_groups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 40),
  items text[] not null default '{}',
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 1 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists rate_hits (
  key text primary key,
  hits integer not null,
  reset_time timestamptz not null
);

alter table projects enable row level security;
alter table experience enable row level security;
alter table skill_groups enable row level security;
alter table messages enable row level security;
alter table admins enable row level security;
alter table rate_hits enable row level security;
