-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/agbwralvlvrufhebtkzj/sql/new
create table if not exists public.community_feedback (
  id text primary key,
  name text not null,
  contact text not null,
  message text not null,
  role text not null default 'Community Builder',
  created_at timestamptz not null default now()
);

alter table public.community_feedback enable row level security;

drop policy if exists "Allow public feedback inserts" on public.community_feedback;
create policy "Allow public feedback inserts"
  on public.community_feedback
  for insert
  to anon, authenticated
  with check (true);

-- Public read view that hides private email/phone contact values from public queries
create or replace view public.community_feedback_public as
  select id, name, role, message, created_at
  from public.community_feedback
  order by created_at desc;

grant select on public.community_feedback_public to anon, authenticated;
