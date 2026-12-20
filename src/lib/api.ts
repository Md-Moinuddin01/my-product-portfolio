import {
  analyzeLocalConversation,
  getLocalAnalytics,
  getLocalStore,
  saveLocalStore,
} from '@/lib/nlpFallback';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AnalyticsSummary,
  AnalyzeResponse,
  AppNotification,
  Commitment,
  CommitmentEvent,
  Conversation,
  FeedbackItem,
  ModelExperiment,
  Project,
  ReviewItem,
  Workspace,
} from '@/types';

export function getApiBaseUrl(): string {
  const custom =
    typeof localStorage !== 'undefined' ? localStorage.getItem('promisetrace_api_base_url') : '';
  return (custom || (import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');
}

export type BackendMode = 'fastapi' | 'demo_fallback';

let currentBackendMode: BackendMode = 'fastapi';
const modeListeners = new Set<(mode: BackendMode) => void>();

export function getBackendMode(): BackendMode {
  return currentBackendMode;
}

export function subscribeBackendMode(cb: (mode: BackendMode) => void) {
  modeListeners.add(cb);
  return () => {
    modeListeners.delete(cb);
  };
}

function setBackendMode(mode: BackendMode) {
  if (currentBackendMode !== mode) {
    currentBackendMode = mode;
    modeListeners.forEach((cb) => cb(mode));
  }
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const base = getApiBaseUrl();
  const url = `${base}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      const txt = await res.text();
      throw new Error(txt || `HTTP ${res.status}`);
    }
    setBackendMode('fastapi');
    return (await res.json()) as T;
  } catch (err) {
    setBackendMode('demo_fallback');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function uid() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2, 10)}`;
}

export const api = {
  async checkHealth(): Promise<{ status: string; mode: BackendMode }> {
    try {
      await apiFetch('/api/health');
      return { status: 'ok', mode: 'fastapi' };
    } catch {
      return { status: 'offline', mode: 'demo_fallback' };
    }
  },

  async listWorkspaces(): Promise<Workspace[]> {
    try {
      return await apiFetch<Workspace[]>('/api/workspaces');
    } catch {
      return getLocalStore().workspaces;
    }
  },

  async createWorkspace(name: string, description: string, ownerId: string): Promise<Workspace> {
    try {
      return await apiFetch<Workspace>('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name, description, owner_id: ownerId }),
      });
    } catch {
      const store = getLocalStore();
      const ws: Workspace = {
        id: uid(),
        name,
        slug: `${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString(36)}`,
        description,
        is_demo: false,
        owner_id: ownerId,
        created_at: new Date().toISOString(),
        members: [
          { id: uid(), workspace_id: '', user_id: ownerId, email: 'owner@promisetrace.ai', full_name: 'Workspace Owner', role: 'owner', joined_at: new Date().toISOString() },
        ],
        projects: [],
      };
      ws.members[0].workspace_id = ws.id;
      store.workspaces.unshift(ws);
      saveLocalStore(store);
      return ws;
    }
  },

  async createProject(workspaceId: string, name: string, code: string, description: string): Promise<Project> {
    try {
      return await apiFetch<Project>('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ workspace_id: workspaceId, name, code, description }),
      });
    } catch {
      const store = getLocalStore();
      const proj: Project = {
        id: uid(),
        workspace_id: workspaceId,
        name,
        code: code.toUpperCase(),
        description,
        status: 'active',
        created_at: new Date().toISOString(),
      };
      const ws = store.workspaces.find((w) => w.id === workspaceId);
      if (ws) ws.projects.unshift(proj);
      saveLocalStore(store);
      return proj;
    }
  },

  async listConversations(workspaceId: string): Promise<Conversation[]> {
    try {
      return await apiFetch<Conversation[]>(`/api/conversations?workspace_id=${encodeURIComponent(workspaceId)}`);
    } catch {
      return getLocalStore().conversations.filter((c) => c.workspace_id === workspaceId);
    }
  },

  async deleteConversation(conversationId: string): Promise<void> {
    try {
      await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}`, { method: 'DELETE' });
    } catch {
      const store = getLocalStore();
      store.conversations = store.conversations.filter((c) => c.id !== conversationId);
      delete store.messagesByConv[conversationId];
      saveLocalStore(store);
    }
  },

  async getConversationAnalysis(conversationId: string) {
    try {
      return await apiFetch<{
        conversation: Conversation;
        message_analyses: AnalyzeResponse['message_analyses'];
        commitments: Commitment[];
        events: CommitmentEvent[];
      }>(`/api/conversations/${encodeURIComponent(conversationId)}/analysis`);
    } catch {
      const store = getLocalStore();
      const conv = store.conversations.find((c) => c.id === conversationId);
      if (!conv) throw new Error('Conversation not found');
      return {
        conversation: conv,
        message_analyses: store.messagesByConv[conversationId] || [],
        commitments: store.commitments.filter((c) => c.conversation_id === conversationId),
        events: store.events.filter((e) => e.conversation_id === conversationId),
      };
    }
  },

  async analyzeConversation(payload: {
    workspace_id: string;
    project_id?: string | null;
    title?: string;
    source_type?: string;
    language_hint?: string;
    persist?: boolean;
    messages: { speaker: string; original_text: string; message_timestamp?: string }[];
  }): Promise<AnalyzeResponse> {
    try {
      return await apiFetch<AnalyzeResponse>('/api/analyze', {
        method: 'POST',
        body: JSON.stringify({ ...payload, is_demo_mode: false }),
      });
    } catch {
      const store = getLocalStore();
      const ws = store.workspaces.find((w) => w.id === payload.workspace_id);
      const proj = ws?.projects.find((p) => p.id === payload.project_id);
      const res = analyzeLocalConversation(payload.messages, [], proj?.name, payload.language_hint || 'auto');
      const convId = uid();
      const now = new Date().toISOString();
      const title = payload.title || `Analyzed Thread (${payload.messages.length} msgs)`;

      if (payload.persist !== false) {
        const conv: Conversation = {
          id: convId,
          workspace_id: payload.workspace_id,
          project_id: payload.project_id || null,
          project_name: proj?.name || null,
          title,
          source_type: (payload.source_type as Conversation['source_type']) || 'manual',
          original_language: 'mixed',
          participants: Array.from(new Set(payload.messages.map((m) => m.speaker))),
          message_count: payload.messages.length,
          analysis_status: res.review_items.length ? 'needs_review' : 'analyzed',
          commitments_detected: res.created_commitments.length,
          is_synthetic: false,
          created_at: now,
        };
        store.conversations.unshift(conv);
        store.messagesByConv[convId] = res.message_analyses;

        res.created_commitments.forEach((c) => {
          c.workspace_id = payload.workspace_id;
          c.project_id = payload.project_id || null;
          c.project_name = proj?.name || null;
          c.conversation_id = convId;
          c.conversation_title = title;
          c.commitment_code = `CMT-${101 + store.commitments.length}`;
          store.commitments.unshift(c);
        });
        res.events.forEach((e) => {
          e.conversation_id = convId;
          store.events.push(e);
        });
        res.review_items.forEach((r) => {
          r.workspace_id = payload.workspace_id;
          r.conversation_id = convId;
          r.conversation_title = title;
          store.reviews.unshift(r);
        });
        store.notifications.unshift({
          id: uid(),
          workspace_id: payload.workspace_id,
          category: 'commitment_created',
          title: `Analyzed ${title}`,
          body: `Detected ${res.created_commitments.length} commitments and ${res.events.length} events (Demo Fallback Mode).`,
          link_path: '/commitments',
          is_read: false,
          created_at: now,
        });
        saveLocalStore(store);
      }
      return { ...res, conversation_id: convId };
    }
  },

  async listCommitments(workspaceId: string, filters?: { status?: string; owner?: string; project_id?: string; language?: string; include_archived?: boolean }): Promise<Commitment[]> {
    const params = new URLSearchParams({ workspace_id: workspaceId });
    if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters?.owner && filters.owner !== 'all') params.set('owner', filters.owner);
    if (filters?.project_id && filters.project_id !== 'all') params.set('project_id', filters.project_id);
    if (filters?.language && filters.language !== 'all') params.set('language', filters.language);
    if (filters?.include_archived) params.set('include_archived', 'true');
    try {
      return await apiFetch<Commitment[]>(`/api/commitments?${params.toString()}`);
    } catch {
      return getLocalStore().commitments.filter((c) => {
        if (c.workspace_id !== workspaceId) return false;
        if (!filters?.include_archived && c.is_archived) return false;
        if (filters?.status && filters.status !== 'all' && c.status !== filters.status) return false;
        if (filters?.owner && filters.owner !== 'all' && c.owner.toLowerCase() !== filters.owner.toLowerCase()) return false;
        if (filters?.project_id && filters.project_id !== 'all' && c.project_id !== filters.project_id) return false;
        if (filters?.language && filters.language !== 'all' && c.original_language !== filters.language) return false;
        return true;
      });
    }
  },

  async createCommitment(payload: {
    workspace_id: string;
    project_id?: string | null;
    task: string;
    owner: string;
    deadline: string;
    status?: Commitment['status'];
    supporting_quote?: string;
  }): Promise<Commitment> {
    try {
      return await apiFetch<Commitment>('/api/commitments', { method: 'POST', body: JSON.stringify(payload) });
    } catch {
      const store = getLocalStore();
      const now = new Date().toISOString();
      const ws = store.workspaces.find((w) => w.id === payload.workspace_id);
      const proj = ws?.projects.find((p) => p.id === payload.project_id);
      const cm: Commitment = {
        id: uid(),
        commitment_code: `CMT-${101 + store.commitments.length}`,
        workspace_id: payload.workspace_id,
        project_id: payload.project_id || null,
        project_name: proj?.name || null,
        task: payload.task,
        deliverables: [payload.task],
        owner: payload.owner,
        deadline: payload.deadline || 'Unspecified',
        status: payload.status || 'active',
        confidence: 1.0,
        original_language: 'en',
        supporting_quote: payload.supporting_quote || payload.task,
        is_archived: false,
        created_at: now,
        updated_at: now,
      };
      store.commitments.unshift(cm);
      store.events.push({
        id: uid(),
        commitment_id: cm.id,
        event_type: 'created',
        new_state: { owner: cm.owner, deadline: cm.deadline, status: cm.status },
        evidence_text: cm.supporting_quote || cm.task,
        speaker: cm.owner,
        confidence: 1.0,
        explanation: 'Created manually in Commitment Ledger.',
        actor_type: 'human_reviewer',
        created_at: now,
      });
      saveLocalStore(store);
      return cm;
    }
  },

  async getCommitmentDetail(commitmentId: string): Promise<{
    commitment: Commitment;
    events: CommitmentEvent[];
    reviews: ReviewItem[];
    conversation_messages: any[];
  }> {
    try {
      return await apiFetch(`/api/commitments/${encodeURIComponent(commitmentId)}`);
    } catch {
      const store = getLocalStore();
      const cm = store.commitments.find((c) => c.id === commitmentId);
      if (!cm) throw new Error('Commitment not found');
      return {
        commitment: cm,
        events: store.events.filter((e) => e.commitment_id === commitmentId),
        reviews: store.reviews.filter((r) => r.commitment_id === commitmentId),
        conversation_messages: cm.conversation_id ? store.messagesByConv[cm.conversation_id] || [] : [],
      };
    }
  },

  async updateCommitment(commitmentId: string, patch: Partial<Commitment> & { explanation?: string }): Promise<Commitment> {
    try {
      return await apiFetch<Commitment>(`/api/commitments/${encodeURIComponent(commitmentId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } catch {
      const store = getLocalStore();
      const idx = store.commitments.findIndex((c) => c.id === commitmentId);
      if (idx === -1) throw new Error('Commitment not found');
      const prev = { ...store.commitments[idx] };
      const now = new Date().toISOString();
      const updated = { ...prev, ...patch, updated_at: now };
      store.commitments[idx] = updated;
      store.events.push({
        id: uid(),
        commitment_id: commitmentId,
        event_type: 'human_edited',
        previous_state: { task: prev.task, owner: prev.owner, deadline: prev.deadline, status: prev.status },
        new_state: { task: updated.task, owner: updated.owner, deadline: updated.deadline, status: updated.status },
        evidence_text: patch.explanation || 'Updated in Commitment Ledger',
        speaker: 'Reviewer',
        confidence: 1.0,
        explanation: patch.explanation || 'Updated manually.',
        actor_type: 'human_reviewer',
        created_at: now,
      });
      saveLocalStore(store);
      return updated;
    }
  },

  async deleteCommitment(commitmentId: string): Promise<void> {
    try {
      await apiFetch(`/api/commitments/${encodeURIComponent(commitmentId)}`, { method: 'DELETE' });
    } catch {
      const store = getLocalStore();
      store.commitments = store.commitments.filter((c) => c.id !== commitmentId);
      store.events = store.events.filter((e) => e.commitment_id !== commitmentId);
      saveLocalStore(store);
    }
  },

  async resolveCommitment(payload: {
    commitment_id: string;
    action: 'complete' | 'cancel' | 'expire' | 'reactivate' | 'reassign' | 'update_deadline';
    new_owner?: string;
    new_deadline?: string;
    evidence_text?: string;
  }): Promise<Commitment> {
    try {
      return await apiFetch<Commitment>('/api/commitments/resolve', { method: 'POST', body: JSON.stringify(payload) });
    } catch {
      const patch: Partial<Commitment> & { explanation?: string } = { explanation: payload.evidence_text || `Action: ${payload.action}` };
      if (payload.action === 'complete') patch.status = 'completed';
      if (payload.action === 'cancel') patch.status = 'cancelled';
      if (payload.action === 'expire') patch.status = 'expired';
      if (payload.action === 'reactivate') patch.status = 'active';
      if (payload.action === 'reassign' && payload.new_owner) { patch.owner = payload.new_owner; patch.status = 'modified'; }
      if (payload.action === 'update_deadline' && payload.new_deadline) { patch.deadline = payload.new_deadline; patch.status = 'modified'; }
      return this.updateCommitment(payload.commitment_id, patch);
    }
  },

  async listReviews(workspaceId: string, status?: string): Promise<ReviewItem[]> {
    const params = new URLSearchParams({ workspace_id: workspaceId });
    if (status && status !== 'all') params.set('status', status);
    try {
      return await apiFetch<ReviewItem[]>(`/api/reviews?${params.toString()}`);
    } catch {
      return getLocalStore().reviews.filter((r) => r.workspace_id === workspaceId && (!status || status === 'all' || r.status === status));
    }
  },

  async submitReview(payload: {
    review_item_id: string;
    decision: 'approved' | 'rejected' | 'edited' | 'merged' | 'split' | 'resolved';
    edited_task?: string;
    edited_owner?: string;
    edited_deadline?: string;
    linked_commitment_id?: string;
    reviewer_notes?: string;
  }): Promise<ReviewItem> {
    try {
      return await apiFetch<ReviewItem>('/api/reviews', { method: 'POST', body: JSON.stringify(payload) });
    } catch {
      const store = getLocalStore();
      const idx = store.reviews.findIndex((r) => r.id === payload.review_item_id);
      if (idx === -1) throw new Error('Review item not found');
      const now = new Date().toISOString();
      const rv = { ...store.reviews[idx], status: payload.decision, reviewer_notes: payload.reviewer_notes, resolved_at: now };
      store.reviews[idx] = rv;

      const cid = payload.linked_commitment_id || rv.commitment_id;
      if (cid) {
        const cmIdx = store.commitments.findIndex((c) => c.id === cid);
        if (cmIdx !== -1) {
          const prev = { ...store.commitments[cmIdx] };
          const next = {
            ...prev,
            task: payload.edited_task || prev.task,
            owner: payload.edited_owner || prev.owner,
            deadline: payload.edited_deadline || prev.deadline,
            status:
              payload.decision === 'approved'
                ? ('active' as const)
                : payload.decision === 'rejected'
                ? ('cancelled' as const)
                : payload.decision === 'edited'
                ? ('modified' as const)
                : prev.status,
            updated_at: now,
          };
          store.commitments[cmIdx] = next;
          store.events.push({
            id: uid(),
            commitment_id: cid,
            conversation_id: rv.conversation_id,
            message_id: rv.message_id,
            event_type: `human_${payload.decision}`,
            previous_state: { task: prev.task, owner: prev.owner, deadline: prev.deadline, status: prev.status },
            new_state: { task: next.task, owner: next.owner, deadline: next.deadline, status: next.status },
            evidence_text: rv.original_text,
            speaker: 'Human Reviewer',
            confidence: 1.0,
            explanation: payload.reviewer_notes || `Human review decision: ${payload.decision}`,
            actor_type: 'human_reviewer',
            created_at: now,
          });
        }
      }
      saveLocalStore(store);
      return rv;
    }
  },

  async getAnalytics(workspaceId: string): Promise<AnalyticsSummary> {
    try {
      return await apiFetch<AnalyticsSummary>(`/api/analytics?workspace_id=${encodeURIComponent(workspaceId)}`);
    } catch {
      return getLocalAnalytics(workspaceId);
    }
  },

  async listExperiments(workspaceId: string): Promise<ModelExperiment[]> {
    try {
      return await apiFetch<ModelExperiment[]>(`/api/experiments?workspace_id=${encodeURIComponent(workspaceId)}`);
    } catch {
      return getLocalStore().experiments.filter((e) => e.workspace_id === workspaceId);
    }
  },

  async evaluateExperiment(payload: { workspace_id: string; experiment_id?: string; config_key: string; name?: string }) {
    try {
      return await apiFetch<any>('/api/evaluate', { method: 'POST', body: JSON.stringify(payload) });
    } catch {
      // Honest illustrative fallback ONLY when live Python backend is offline
      const store = getLocalStore();
      const illustrativeMap: Record<string, { sa: number; ent: number; match: number; state: number; acc: number }> = {
        baseline_a: { sa: 0.48, ent: 0.42, match: 0.38, state: 0.35, acc: 0.5 },
        baseline_b: { sa: 0.64, ent: 0.61, match: 0.66, state: 0.54, acc: 0.667 },
        ablation_a: { sa: 0.56, ent: 0.74, match: 0.71, state: 0.58, acc: 0.583 },
        ablation_b: { sa: 0.78, ent: 0.79, match: 0.44, state: 0.52, acc: 0.667 },
        proposed: { sa: 0.87, ent: 0.86, match: 0.83, state: 0.84, acc: 0.917 },
      };
      const m = illustrativeMap[payload.config_key] || illustrativeMap.proposed;
      const result = {
        id: uid(),
        experiment_id: payload.experiment_id || uid(),
        config_key: payload.config_key,
        is_illustrative_demo: true,
        sample_size: 12,
        speech_act_f1: m.sa,
        entity_extraction_f1: m.ent,
        commitment_matching_f1: m.match,
        state_change_f1: m.state,
        final_state_accuracy: m.acc,
        precision_macro: m.sa,
        recall_macro: Number((m.sa - 0.02).toFixed(3)),
        macro_f1: m.sa,
        confusion_matrix: {
          labels: ['Commitment', 'Modification', 'Completion', 'Cancellation'],
          matrix: [
            [4, 0, 0, 0],
            [0, 3, 0, 0],
            [0, 0, 2, 0],
            [0, 0, 0, 2],
          ],
        },
        error_analysis: [
          {
            text: 'Main shayad next week kar paunga',
            expected: 'Implicit or uncertain commitment',
            predicted: payload.config_key === 'baseline_a' ? 'Explicit commitment' : 'Implicit or uncertain commitment',
            note: 'Illustrative demo snapshot (start FastAPI backend for live scikit-learn evaluation).',
          },
        ],
        evaluated_at: new Date().toISOString(),
      };
      const exp = store.experiments.find((e) => e.id === payload.experiment_id || e.config_key === payload.config_key);
      if (exp) {
        exp.status = 'demo_illustrative';
        exp.latest_result = result;
      } else {
        store.experiments.push({
          id: result.experiment_id,
          workspace_id: payload.workspace_id,
          name: payload.name || `Custom (${payload.config_key})`,
          config_key: payload.config_key as ModelExperiment['config_key'],
          description: 'Custom evaluation run (illustrative offline demo)',
          dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)',
          status: 'demo_illustrative',
          created_at: new Date().toISOString(),
          latest_result: result,
        });
      }
      saveLocalStore(store);
      return result;
    }
  },

  async listNotifications(workspaceId: string): Promise<AppNotification[]> {
    try {
      return await apiFetch<AppNotification[]>(`/api/notifications?workspace_id=${encodeURIComponent(workspaceId)}`);
    } catch {
      return getLocalStore().notifications.filter((n) => n.workspace_id === workspaceId);
    }
  },

  async markNotificationsRead(workspaceId: string): Promise<void> {
    try {
      await apiFetch(`/api/notifications/mark-read?workspace_id=${encodeURIComponent(workspaceId)}`, { method: 'POST' });
    } catch {
      const store = getLocalStore();
      store.notifications.forEach((n) => {
        if (n.workspace_id === workspaceId) n.is_read = true;
      });
      saveLocalStore(store);
    }
  },

  async listFeedback(workspaceId?: string): Promise<FeedbackItem[]> {
    const collected: FeedbackItem[] = [];
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('feedback')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
        if (!error && data) {
          collected.push(...(data as FeedbackItem[]));
        } else {
          const { data: pubData } = await supabase
            .from('community_feedback_public')
            .select('id, name, role, message, created_at')
            .order('created_at', { ascending: false })
            .limit(50);
          if (Array.isArray(pubData)) {
            pubData.forEach((r) => {
              collected.push({
                id: String(r.id),
                author_name: String(r.name),
                category: (['bug', 'feature', 'nlp_accuracy', 'ui_ux', 'general'].includes(String(r.role))
                  ? r.role
                  : 'general') as FeedbackItem['category'],
                title: String(r.role || 'Feedback'),
                description: String(r.message),
                status: 'open',
                created_at: String(r.created_at || new Date().toISOString()),
              });
            });
          }
        }
      } catch {
        // fall through to FastAPI / local store
      }
    }
    try {
      const q = workspaceId ? `?workspace_id=${encodeURIComponent(workspaceId)}` : '';
      const apiRows = await apiFetch<FeedbackItem[]>(`/api/feedback${q}`);
      apiRows.forEach((row) => {
        if (!collected.some((c) => c.id === row.id)) collected.push(row);
      });
    } catch {
      const store = getLocalStore();
      (store.feedback || [])
        .filter((f) => !workspaceId || !f.workspace_id || f.workspace_id === workspaceId)
        .forEach((row) => {
          if (!collected.some((c) => c.id === row.id)) collected.push(row);
        });
    }
    return collected;
  },

  async submitFeedback(payload: {
    workspace_id?: string | null;
    author_name: string;
    author_email?: string;
    category: FeedbackItem['category'];
    title: string;
    description: string;
    route_path?: string;
    github_issue_url?: string;
  }): Promise<FeedbackItem> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('feedback')
          .insert({
            workspace_id: null,
            author_name: payload.author_name,
            author_email: payload.author_email || null,
            category: payload.category,
            title: payload.title,
            description: payload.description,
            route_path: payload.route_path || null,
            github_issue_url: payload.github_issue_url || null,
          })
          .select()
          .single();
        if (!error && data) return data as FeedbackItem;

        // Fallback to existing community_feedback table if 003 migration is not applied yet
        await supabase.from('community_feedback').insert({
          id: uid(),
          name: payload.author_name,
          contact: payload.author_email || 'in-app-feedback',
          role: payload.category,
          message: `[${payload.title}] ${payload.description}`,
        });
      } catch {
        // fall through to FastAPI / local store
      }
    }
    try {
      return await apiFetch<FeedbackItem>('/api/feedback', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      const store = getLocalStore();
      const item: FeedbackItem = {
        id: uid(),
        workspace_id: payload.workspace_id || null,
        author_name: payload.author_name,
        author_email: payload.author_email || null,
        category: payload.category,
        title: payload.title,
        description: payload.description,
        route_path: payload.route_path || null,
        github_issue_url: payload.github_issue_url || null,
        status: 'open',
        created_at: new Date().toISOString(),
      };
      store.feedback = [item, ...(store.feedback || [])];
      saveLocalStore(store);
      return item;
    }
  },
};
