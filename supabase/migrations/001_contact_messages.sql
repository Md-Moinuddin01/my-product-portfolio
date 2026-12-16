-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/agbwralvlvrufhebtkzj/sql/new
create table if not exists public.contact_messages (
  id text primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "Allow public contact inserts" on public.contact_messages;
create policy "Allow public contact inserts"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (true);
