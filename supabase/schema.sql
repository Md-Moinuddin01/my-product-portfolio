-- PromiseTrace AI — Supabase PostgreSQL Schema & Row Level Security
-- Covers all 14 core tables with foreign keys, indexes, constraints, and RLS policies.

create extension if not exists "pgcrypto";

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  role_title text default 'Product Lead',
  preferred_language text default 'auto' check (preferred_language in ('auto', 'en', 'hi', 'hinglish')),
  notification_preferences jsonb not null default '{"new_commitments": true, "deadline_drift": true, "human_review": true, "cancellations": true}'::jsonb,
  privacy_settings jsonb not null default '{"preserve_original_text": true, "mask_pii_exports": false, "retention_days": 365}'::jsonb,
  model_preferences jsonb not null default '{"model_id": "proposed-v1", "confidence_threshold": 0.72, "auto_queue_ambiguous": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  is_demo boolean not null default false,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. workspace_members
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'reviewer', 'member', 'viewer')),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- 4. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  code text not null,
  description text,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, code)
);

-- 5. conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  source_type text not null default 'manual' check (source_type in ('manual', 'csv', 'json', 'txt', 'sample')),
  original_language text not null default 'auto' check (original_language in ('auto', 'en', 'hi', 'hinglish', 'mixed')),
  participants text[] not null default '{}',
  message_count integer not null default 0,
  analysis_status text not null default 'pending' check (analysis_status in ('pending', 'analyzing', 'analyzed', 'needs_review', 'failed')),
  commitments_detected integer not null default 0,
  is_synthetic boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. messages (strictly preserves original_text; never overwritten by normalized_text)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sequence_index integer not null,
  speaker text not null,
  original_text text not null,
  normalized_text text,
  detected_language text not null default 'en',
  message_timestamp timestamptz not null default now(),
  speech_act text,
  classification_confidence real,
  created_at timestamptz not null default now(),
  unique (conversation_id, sequence_index)
);

-- 7. commitments
create table if not exists public.commitments (
  id uuid primary key default gen_random_uuid(),
  commitment_code text not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  task text not null,
  deliverables text[] not null default '{}',
  owner text not null,
  deadline text,
  deadline_iso timestamptz,
  status text not null default 'active' check (status in ('active', 'proposed', 'modified', 'completed', 'unconfirmed_completion', 'cancelled', 'unresolved', 'expired', 'archived')),
  confidence real not null default 0.0 check (confidence >= 0.0 and confidence <= 1.0),
  similarity_score real,
  original_language text not null default 'en',
  supporting_message_id uuid references public.messages(id) on delete set null,
  supporting_quote text,
  ambiguity_note text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, commitment_code)
);

-- 8. commitment_events (complete immutable audit & drift history)
create table if not exists public.commitment_events (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  event_type text not null check (event_type in (
    'created', 'accepted', 'deadline_modified', 'owner_reassigned',
    'scope_modified', 'deliverable_split', 'completed',
    'unconfirmed_completion', 'cancelled', 'contradiction',
    'expired', 'human_approved', 'human_rejected', 'human_edited', 'merged'
  )),
  previous_state jsonb,
  new_state jsonb,
  evidence_text text not null,
  speaker text,
  confidence real,
  similarity_score real,
  explanation text,
  actor_type text not null default 'nlp_engine' check (actor_type in ('nlp_engine', 'human_reviewer', 'system')),
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 9. extracted_entities
create table if not exists public.extracted_entities (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  entity_type text not null check (entity_type in ('owner', 'task', 'deadline', 'deliverable', 'project', 'date_reference', 'commitment_reference')),
  entity_value text not null,
  normalized_value text,
  span_start integer,
  span_end integer,
  confidence real,
  created_at timestamptz not null default now()
);

-- 10. predictions
create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  model_name text not null,
  speech_act text not null,
  classification_confidence real not null,
  matched_commitment_id uuid references public.commitments(id) on delete set null,
  similarity_score real,
  matching_evidence text,
  candidate_matches jsonb not null default '[]'::jsonb,
  change_type text not null,
  uncertainty_explanation text,
  is_demo_mode boolean not null default false,
  created_at timestamptz not null default now()
);

-- 11. review_items
create table if not exists public.review_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid references public.messages(id) on delete set null,
  commitment_id uuid references public.commitments(id) on delete set null,
  prediction_id uuid references public.predictions(id) on delete set null,
  reason_category text not null check (reason_category in (
    'low_confidence', 'ambiguous_reference', 'conflicting_deadline',
    'multiple_candidates', 'missing_owner', 'unclear_completion'
  )),
  summary text not null,
  original_text text not null,
  normalized_text text,
  proposed_action jsonb not null default '{}'::jsonb,
  candidate_commitments jsonb not null default '[]'::jsonb,
  confidence real not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'edited', 'merged', 'split', 'resolved')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewer_notes text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- 12. model_experiments
create table if not exists public.model_experiments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  config_key text not null check (config_key in ('baseline_a', 'baseline_b', 'proposed', 'ablation_a', 'ablation_b')),
  description text,
  dataset_split text not null default 'train:70 / val:15 / test:15',
  status text not null default 'not_evaluated' check (status in ('not_evaluated', 'running', 'evaluated', 'demo_illustrative')),
  hyperparameters jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 13. evaluation_results
create table if not exists public.evaluation_results (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid not null references public.model_experiments(id) on delete cascade,
  is_illustrative_demo boolean not null default false,
  speech_act_f1 real,
  entity_extraction_f1 real,
  commitment_matching_f1 real,
  state_change_f1 real,
  final_state_accuracy real,
  precision_macro real,
  recall_macro real,
  macro_f1 real,
  confusion_matrix jsonb,
  error_analysis jsonb not null default '[]'::jsonb,
  evaluated_at timestamptz not null default now()
);

-- 14. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  category text not null check (category in ('commitment_created', 'deadline_drift', 'reassigned', 'cancelled', 'completed', 'review_needed', 'system')),
  title text not null,
  body text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. feedback (in-app product & NLP feedback synced with GitHub / Supabase)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null default 'Anonymous',
  author_email text,
  category text not null default 'general' check (category in ('bug', 'feature', 'nlp_accuracy', 'ui_ux', 'general')),
  title text not null,
  description text not null,
  route_path text,
  github_issue_url text,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_workspace_members_user on public.workspace_members(user_id);
create index if not exists idx_projects_workspace on public.projects(workspace_id);
create index if not exists idx_conversations_workspace on public.conversations(workspace_id);
create index if not exists idx_messages_conversation on public.messages(conversation_id, sequence_index);
create index if not exists idx_commitments_workspace_status on public.commitments(workspace_id, status);
create index if not exists idx_commitment_events_commitment on public.commitment_events(commitment_id, created_at);
create index if not exists idx_extracted_entities_message on public.extracted_entities(message_id);
create index if not exists idx_predictions_conversation on public.predictions(conversation_id);
create index if not exists idx_review_items_workspace_status on public.review_items(workspace_id, status);
create index if not exists idx_notifications_workspace_read on public.notifications(workspace_id, is_read);

-- Helper function for RLS workspace membership check
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = ws_id and wm.user_id = auth.uid()
  );
$$;

-- Enable Row Level Security across all 14 tables
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.commitments enable row level security;
alter table public.commitment_events enable row level security;
alter table public.extracted_entities enable row level security;
alter table public.predictions enable row level security;
alter table public.review_items enable row level security;
alter table public.model_experiments enable row level security;
alter table public.evaluation_results enable row level security;
alter table public.notifications enable row level security;
alter table public.feedback enable row level security;

-- RLS Policies (idempotent)
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "Workspace members can view workspaces" on public.workspaces;
create policy "Workspace members can view workspaces" on public.workspaces
  for select using (public.is_workspace_member(id) or owner_id = auth.uid() or is_demo = true);
drop policy if exists "Authenticated users can create workspaces" on public.workspaces;
create policy "Authenticated users can create workspaces" on public.workspaces
  for insert with check (auth.uid() = owner_id);
drop policy if exists "Owners can update workspaces" on public.workspaces;
create policy "Owners can update workspaces" on public.workspaces
  for update using (owner_id = auth.uid());

drop policy if exists "Members can view workspace_members" on public.workspace_members;
create policy "Members can view workspace_members" on public.workspace_members
  for select using (public.is_workspace_member(workspace_id));
drop policy if exists "Owners can manage workspace_members" on public.workspace_members;
create policy "Owners can manage workspace_members" on public.workspace_members
  for all using (
    exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

drop policy if exists "Workspace members can access projects" on public.projects;
create policy "Workspace members can access projects" on public.projects
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace members can access conversations" on public.conversations;
create policy "Workspace members can access conversations" on public.conversations
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace members can access messages" on public.messages;
create policy "Workspace members can access messages" on public.messages
  for all using (
    exists (select 1 from public.conversations c where c.id = conversation_id and public.is_workspace_member(c.workspace_id))
  );

drop policy if exists "Workspace members can access commitments" on public.commitments;
create policy "Workspace members can access commitments" on public.commitments
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace members can access commitment_events" on public.commitment_events;
create policy "Workspace members can access commitment_events" on public.commitment_events
  for all using (
    exists (select 1 from public.commitments cm where cm.id = commitment_id and public.is_workspace_member(cm.workspace_id))
  );

drop policy if exists "Workspace members can access extracted_entities" on public.extracted_entities;
create policy "Workspace members can access extracted_entities" on public.extracted_entities
  for all using (
    exists (select 1 from public.conversations c where c.id = conversation_id and public.is_workspace_member(c.workspace_id))
  );

drop policy if exists "Workspace members can access predictions" on public.predictions;
create policy "Workspace members can access predictions" on public.predictions
  for all using (
    exists (select 1 from public.conversations c where c.id = conversation_id and public.is_workspace_member(c.workspace_id))
  );

drop policy if exists "Workspace members can access review_items" on public.review_items;
create policy "Workspace members can access review_items" on public.review_items
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace members can access model_experiments" on public.model_experiments;
create policy "Workspace members can access model_experiments" on public.model_experiments
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Workspace members can access evaluation_results" on public.evaluation_results;
create policy "Workspace members can access evaluation_results" on public.evaluation_results
  for all using (
    exists (select 1 from public.model_experiments me where me.id = experiment_id and public.is_workspace_member(me.workspace_id))
  );

drop policy if exists "Workspace members can access notifications" on public.notifications;
create policy "Workspace members can access notifications" on public.notifications
  for all using (public.is_workspace_member(workspace_id));

drop policy if exists "Users can submit and view workspace feedback" on public.feedback;
create policy "Users can submit and view workspace feedback" on public.feedback
  for select using (
    workspace_id is null or public.is_workspace_member(workspace_id) or user_id = auth.uid()
  );

drop policy if exists "Allow public feedback inserts" on public.feedback;
create policy "Allow public feedback inserts" on public.feedback
  for insert to anon, authenticated
  with check (true);
