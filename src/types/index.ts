export type LanguageCode = 'auto' | 'en' | 'hi' | 'hinglish' | 'mixed';

export type SpeechAct =
  | 'Request'
  | 'Proposal'
  | 'Explicit commitment'
  | 'Implicit or uncertain commitment'
  | 'Acceptance'
  | 'Modification'
  | 'Completion'
  | 'Cancellation'
  | 'Unrelated message';

export type CommitmentStatus =
  | 'active'
  | 'proposed'
  | 'modified'
  | 'completed'
  | 'unconfirmed_completion'
  | 'cancelled'
  | 'unresolved'
  | 'expired'
  | 'archived';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role_title: string;
  preferred_language: LanguageCode;
  notification_preferences: {
    new_commitments: boolean;
    deadline_drift: boolean;
    human_review: boolean;
    cancellations: boolean;
  };
  privacy_settings: {
    preserve_original_text: boolean;
    mask_pii_exports: boolean;
    retention_days: number;
  };
  model_preferences: {
    model_id: string;
    confidence_threshold: number;
    auto_queue_ambiguous: boolean;
  };
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  code: string;
  description?: string;
  status: 'active' | 'archived';
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'admin' | 'reviewer' | 'member' | 'viewer';
  joined_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description?: string;
  is_demo: boolean;
  owner_id: string;
  created_at: string;
  members: WorkspaceMember[];
  projects: Project[];
}

export interface Conversation {
  id: string;
  workspace_id: string;
  project_id?: string | null;
  project_name?: string | null;
  title: string;
  source_type: 'manual' | 'csv' | 'json' | 'txt' | 'sample';
  original_language: LanguageCode;
  participants: string[];
  message_count: number;
  analysis_status: 'pending' | 'analyzing' | 'analyzed' | 'needs_review' | 'failed';
  commitments_detected: number;
  is_synthetic: boolean;
  created_at: string;
}

export interface ExtractedEntity {
  id?: string;
  entity_type:
    | 'owner'
    | 'task'
    | 'deadline'
    | 'deliverable'
    | 'project'
    | 'date_reference'
    | 'commitment_reference';
  entity_value: string;
  normalized_value?: string;
  confidence: number;
}

export interface CandidateMatch {
  commitment_id: string;
  commitment_code: string;
  task: string;
  owner: string;
  status: string;
  similarity_score: number;
  evidence: string;
}

export interface MessageAnalysis {
  message_id: string;
  sequence_index: number;
  speaker: string;
  message_timestamp: string;
  original_text: string;
  normalized_text: string;
  detected_language: string;
  speech_act: SpeechAct | string;
  classification_confidence: number;
  entities: ExtractedEntity[];
  matching: {
    matched_commitment_id: string | null;
    matched_commitment_code?: string | null;
    similarity_score: number;
    matching_evidence: string;
    candidate_matches: CandidateMatch[];
    note?: string;
  };
  change_type: string;
  affected_commitment_id?: string | null;
  uncertainty_explanation?: string | null;
  requires_review?: boolean;
}

export interface Commitment {
  id: string;
  commitment_code: string;
  workspace_id: string;
  project_id?: string | null;
  project_name?: string | null;
  project_code?: string | null;
  conversation_id?: string | null;
  conversation_title?: string | null;
  task: string;
  deliverables: string[];
  owner: string;
  deadline: string;
  status: CommitmentStatus;
  confidence: number;
  similarity_score?: number | null;
  original_language: string;
  supporting_message_id?: string | null;
  supporting_quote?: string | null;
  ambiguity_note?: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommitmentEvent {
  id: string;
  commitment_id: string;
  commitment_code?: string;
  task?: string;
  conversation_id?: string | null;
  message_id?: string | null;
  event_type: string;
  previous_state?: Record<string, unknown> | null;
  new_state?: Record<string, unknown> | null;
  evidence_text: string;
  speaker?: string;
  confidence?: number;
  similarity_score?: number | null;
  explanation?: string;
  actor_type: 'nlp_engine' | 'human_reviewer' | 'system';
  created_at: string;
}

export interface ReviewItem {
  id: string;
  workspace_id: string;
  conversation_id: string;
  conversation_title?: string;
  message_id?: string;
  commitment_id?: string;
  reason_category:
    | 'low_confidence'
    | 'ambiguous_reference'
    | 'conflicting_deadline'
    | 'multiple_candidates'
    | 'missing_owner'
    | 'unclear_completion';
  summary: string;
  original_text: string;
  normalized_text?: string;
  proposed_action: { explanation?: string };
  candidate_commitments: CandidateMatch[];
  confidence: number;
  status: 'pending' | 'approved' | 'rejected' | 'edited' | 'merged' | 'split' | 'resolved';
  reviewer_notes?: string;
  resolved_at?: string;
  created_at: string;
}

export interface AnalyticsSummary {
  metrics: {
    total_conversations: number;
    total_commitments: number;
    active_commitments: number;
    completed_commitments: number;
    modified_commitments: number;
    cancelled_commitments: number;
    unresolved_commitments: number;
    pending_reviews: number;
    resolved_reviews: number;
  };
  status_distribution: { name: string; value: number }[];
  language_distribution: { name: string; value: number }[];
  speech_act_distribution: { name: string; value: number }[];
  recent_activity: CommitmentEvent[];
}

export interface EvaluationResult {
  id?: string;
  experiment_id?: string;
  config_key?: string;
  is_illustrative_demo: boolean;
  sample_size?: number;
  speech_act_f1: number | null;
  entity_extraction_f1: number | null;
  commitment_matching_f1: number | null;
  state_change_f1: number | null;
  final_state_accuracy: number | null;
  precision_macro: number | null;
  recall_macro: number | null;
  macro_f1: number | null;
  confusion_matrix: { labels: string[]; matrix: number[][] } | null;
  error_analysis: { text: string; expected: string; predicted: string; note: string }[];
  evaluated_at?: string;
}

export interface ModelExperiment {
  id: string;
  workspace_id: string;
  name: string;
  config_key: 'baseline_a' | 'baseline_b' | 'proposed' | 'ablation_a' | 'ablation_b';
  description: string;
  dataset_split: string;
  status: 'not_evaluated' | 'running' | 'evaluated' | 'demo_illustrative';
  created_at: string;
  latest_result: EvaluationResult | null;
}

export interface AppNotification {
  id: string;
  workspace_id: string;
  category: string;
  title: string;
  body: string;
  link_path?: string;
  is_read: boolean;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  workspace_id?: string | null;
  author_name: string;
  author_email?: string | null;
  category: 'bug' | 'feature' | 'nlp_accuracy' | 'ui_ux' | 'general';
  title: string;
  description: string;
  route_path?: string | null;
  github_issue_url?: string | null;
  status: 'open' | 'acknowledged' | 'resolved';
  created_at: string;
}

export interface AnalyzeResponse {
  conversation_id: string;
  is_demo_mode: boolean;
  engine_version: string;
  message_analyses: MessageAnalysis[];
  commitments: Commitment[];
  created_commitments: Commitment[];
  events: CommitmentEvent[];
  review_items: ReviewItem[];
}
