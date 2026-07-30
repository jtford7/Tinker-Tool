-- Tinker Tool accounts: saved-session cloud storage, scoped per signed-in user.
-- Run this once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> paste -> Run).
-- Requires Auth to be enabled on the project (it is by default) — no separate "users" table is
-- created here; auth.users is Supabase's built-in table and this just references it.

create table if not exists saved_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists saved_sessions_user_id_idx on saved_sessions(user_id);

alter table saved_sessions enable row level security;

-- Each policy scopes to auth.uid() = user_id, so a signed-in golfer can only ever see or touch
-- their own rows — the anon key is safe to ship in the client bundle the same way it already is
-- for the read-only equipment tables, since RLS (not app code) is what enforces the boundary here.
drop policy if exists "select own saved sessions" on saved_sessions;
create policy "select own saved sessions" on saved_sessions for select using (auth.uid() = user_id);

drop policy if exists "insert own saved sessions" on saved_sessions;
create policy "insert own saved sessions" on saved_sessions for insert with check (auth.uid() = user_id);

drop policy if exists "update own saved sessions" on saved_sessions;
create policy "update own saved sessions" on saved_sessions for update using (auth.uid() = user_id);

drop policy if exists "delete own saved sessions" on saved_sessions;
create policy "delete own saved sessions" on saved_sessions for delete using (auth.uid() = user_id);
