create extension if not exists pgcrypto;
create table if not exists invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  person_name text not null,
  section text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  submission_id uuid
);
create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  section text not null,
  full_name text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists submissions_name_idx on submissions (lower(full_name));
create table if not exists timesheets (
  id uuid primary key default gen_random_uuid(),
  month text not null,
  title text not null,
  notes text,
  created_at timestamptz not null default now()
);
create table if not exists files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid references submissions(id) on delete cascade,
  timesheet_id uuid references timesheets(id) on delete cascade,
  field text not null,
  label text not null,
  original_name text not null,
  mime text not null,
  size integer not null,
  storage_key text not null,
  created_at timestamptz not null default now()
);
create table if not exists login_attempts (
  key text primary key,
  failures integer not null default 0,
  locked_until timestamptz
);
create table if not exists audit_log (
  id bigserial primary key,
  role text not null,
  action text not null,
  target text,
  at timestamptz not null default now()
);
create index if not exists files_submission_id_idx on files (submission_id);
create index if not exists files_timesheet_id_idx on files (timesheet_id);

-- Lock the tables against Supabase's public API. The portal connects directly and is not affected.
alter table invites enable row level security;
alter table submissions enable row level security;
alter table timesheets enable row level security;
alter table files enable row level security;
alter table login_attempts enable row level security;
alter table audit_log enable row level security;
