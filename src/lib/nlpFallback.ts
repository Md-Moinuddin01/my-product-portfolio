import type {
  AnalyticsSummary,
  AnalyzeResponse,
  AppNotification,
  CandidateMatch,
  Commitment,
  CommitmentEvent,
  Conversation,
  ExtractedEntity,
  FeedbackItem,
  MessageAnalysis,
  ModelExperiment,
  Project,
  ReviewItem,
  Workspace,
} from '@/types';

const STORAGE_KEY = 'promisetrace_local_db_v1';

interface LocalStore {
  workspaces: Workspace[];
  conversations: Conversation[];
  messagesByConv: Record<string, MessageAnalysis[]>;
  commitments: Commitment[];
  events: CommitmentEvent[];
  reviews: ReviewItem[];
  experiments: ModelExperiment[];
  notifications: AppNotification[];
  feedback?: FeedbackItem[];
}

const NORMALIZATION_RULES: [RegExp, string][] = [
  [/\bkal\s+shaam\b/gi, 'tomorrow evening'],
  [/\bkal\b/gi, 'tomorrow'],
  [/\baaj\b/gi, 'today'],
  [/\bparso\b/gi, 'day after tomorrow'],
  [/\bagle\s+hafte\b/gi, 'next week'],
  [/\bkar\s*dunga\b|\bkarunga\b|\bkardunga\b|\bkar\s*dungi\b/gi, 'will complete'],
  [/\bbhej\s*dunga\b|\bbhejunga\b/gi, 'will send'],
  [/\bready\s*kar\s*dunga\b/gi, 'will prepare'],
  [/\bmera\s+hai\b/gi, 'is assigned to me'],
  [/\babhi\s+complete\s+nahi\s+hua\b|\bcomplete\s+nahi\s+hua\b/gi, 'not completed yet'],
  [/\bho\s+gaya\b|\bcomplete\s+ho\s+gaya\b|\bbhej\s+diya\b/gi, 'is completed'],
  [/\bho\s+jayega\b/gi, 'will be completed'],
  [/\bcancel\s+kar\s+dete\s+hain\b|\bcancel\s+karo\b/gi, 'cancel this task'],
  [/\bshayad\b|\bkoshish\s+karunga\b/gi, 'maybe'],
  [/\bkar\s+paunga\b/gi, 'might be able to do'],
  [/\btak\b/gi, 'by'],
  [/\bko\b/gi, 'on'],
  [/\bhaan\b|\btheek\s+hai\b/gi, 'yes agreed'],
  [/कल/g, 'tomorrow'],
  [/शुक्रवार/g, 'Friday'],
  [/रद्द\s*कर\s*देते\s*हैं/g, 'cancel this task'],
  [/अभी\s*पूरा\s*नहीं\s*हुआ/g, 'not completed yet'],
  [/पूरा\s*हो\s*गया|हो\s*गया/g, 'is completed'],
  [/कर\s*दूँगा|करूँगा/g, 'will complete'],
  [/शायद/g, 'maybe'],
  [/तक/g, 'by'],
];

export function detectLanguageClient(text: string): string {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hinglishWords = ['kal', 'aaj', 'tak', 'kar', 'dunga', 'bhej', 'bhejunga', 'mera', 'hai', 'nahi', 'hua', 'jayega', 'shayad', 'haan', 'abhi', 'dete', 'hain', 'ko'];
  const tokens = (text.toLowerCase().match(/[a-z]+/g) || []);
  const hits = tokens.filter((t) => hinglishWords.includes(t)).length;
  if (hasDevanagari && tokens.length > 2) return 'mixed';
  if (hasDevanagari) return 'hi';
  if (hits >= 1) return 'hinglish';
  return 'en';
}

export function normalizeTextClient(text: string): string {
  let out = text.trim();
  for (const [pat, rep] of NORMALIZATION_RULES) {
    out = out.replace(pat, rep);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function uid() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2, 10)}`;
}

export function analyzeLocalConversation(
  messages: { speaker: string; original_text: string; message_timestamp?: string }[],
  existingCommitments: Commitment[] = [],
  projectName?: string,
  languageHint = 'auto',
): Omit<AnalyzeResponse, 'conversation_id'> {
  const working: Commitment[] = existingCommitments.map((c) => ({ ...c, deliverables: [...c.deliverables] }));
  const created: Commitment[] = [];
  const events: CommitmentEvent[] = [];
  const reviews: ReviewItem[] = [];
  const analyses: MessageAnalysis[] = [];
  const now = new Date().toISOString();
  let codeCounter = working.length + 101;

  messages.forEach((m, idx) => {
    const orig = m.original_text.trim();
    const speaker = (m.speaker || 'Speaker').trim();
    const norm = normalizeTextClient(orig);
    const lower = norm.toLowerCase();
    const lang = languageHint === 'auto' ? detectLanguageClient(orig) : languageHint;
    const msgId = uid();

    let speechAct = 'Unrelated message';
    let conf = 0.78;
    let uncertainty: string | null = null;

    if (/\b(cancel|drop this|cancel this task|cannot complete)\b/i.test(lower)) {
      speechAct = 'Cancellation';
      conf = 0.89;
    } else if (/\bnot completed yet\b/i.test(lower) && /\b(by|Monday|Tuesday|Wednesday|Thursday|Friday|tomorrow|next week)\b/i.test(norm)) {
      speechAct = 'Modification';
      conf = 0.85;
    } else if (/\b(is completed|completed|deployed|merged|finished|done!)\b/i.test(lower) && !/\bnot completed\b/i.test(lower)) {
      speechAct = /\?/.test(orig) ? 'Request' : 'Completion';
      conf = /\?/.test(orig) ? 0.71 : 0.88;
      if (/\?/.test(orig)) uncertainty = 'Completion phrased as a question.';
    } else if (/\b(actually|instead|need until|reassign|take over|basic version|split)\b/i.test(lower)) {
      speechAct = 'Modification';
      conf = 0.86;
    } else if (/\b(maybe|might|try to|probably|shayad)\b/i.test(lower)) {
      speechAct = 'Implicit or uncertain commitment';
      conf = 0.64;
      uncertainty = 'Tentative/hedging phrasing detected ("maybe"/"shayad"). Needs human confirmation.';
    } else if (/\b(i'll|i will|will complete|will send|will build|will prepare|assigned to me)\b/i.test(lower)) {
      speechAct = 'Explicit commitment';
      conf = 0.91;
    } else if (/\b(how about|we could|should we)\b/i.test(lower)) {
      speechAct = 'Proposal';
      conf = 0.80;
    } else if (/\b(can you|could you|please|\?)\b/i.test(lower)) {
      speechAct = 'Request';
      conf = 0.83;
    } else if (/\b(yes agreed|sounds good|works for me|confirmed)\b/i.test(lower)) {
      speechAct = 'Acceptance';
      conf = 0.86;
    }

    const entities: ExtractedEntity[] = [];
    const reassignMatch = orig.match(/([A-Z][a-z]+)\s+(?:will take over|will handle)/) || orig.match(/to\s+([A-Z][a-z]+)/);
    const owner = reassignMatch ? reassignMatch[1] : speaker;
    entities.push({ entity_type: 'owner', entity_value: owner, normalized_value: owner, confidence: 0.9 });

    const deadlineMatch = norm.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow(?:\s+evening|\s+morning)?|today|next week|EOD)\b/i);
    const deadline = deadlineMatch ? deadlineMatch[1] : 'Unspecified';
    if (deadlineMatch) {
      entities.push({ entity_type: 'deadline', entity_value: deadline, normalized_value: deadline, confidence: 0.88 });
    }

    const delivMatch = norm.match(/\b(?:the\s+)?([a-zA-Z0-9_-]+(?:\s+[a-zA-Z0-9_-]+){0,2}\s+(?:page|homepage|api|endpoints|script|dashboard|version|module|report|deck|feature|checklist|importer|webhook|frontend|backend))\b/gi) || [];
    const deliverables = Array.from(new Set(delivMatch.map((d) => d.trim())));
    deliverables.forEach((d) => entities.push({ entity_type: 'deliverable', entity_value: d, normalized_value: d.toLowerCase(), confidence: 0.86 }));
    if (projectName) entities.push({ entity_type: 'project', entity_value: projectName, normalized_value: projectName, confidence: 0.95 });

    // Match against working commitments via token Jaccard + owner overlap
    const msgTokens = new Set(lower.split(/\W+/).filter((w) => w.length > 2));
    const hasAnaphora = /\b(it|that|this task|ye task|basic version)\b/i.test(lower);
    const candidates: CandidateMatch[] = working.map((c, cIdx) => {
      const cTokens = new Set(`${c.task} ${c.deliverables.join(' ')} ${c.owner}`.toLowerCase().split(/\W+/).filter((w) => w.length > 2));
      let inter = 0;
      msgTokens.forEach((t) => { if (cTokens.has(t)) inter++; });
      const jaccard = inter / Math.max(1, new Set([...msgTokens, ...cTokens]).size);
      const sameOwner = c.owner.toLowerCase() === speaker.toLowerCase();
      const ownerBoost = sameOwner ? 0.18 : 0;
      const isLast = cIdx === working.length - 1;
      const recencyBoost = isLast && deliverables.length === 0 ? (hasAnaphora ? 0.18 : (sameOwner ? 0.08 : 0)) : 0;
      const score = Number(Math.min(0.96, jaccard * 0.9 + ownerBoost + recencyBoost).toFixed(3));
      return {
        commitment_id: c.id,
        commitment_code: c.commitment_code,
        task: c.task,
        owner: c.owner,
        status: c.status,
        similarity_score: score,
        evidence: ownerBoost > 0 ? `Token overlap + same speaker (${speaker})` : 'Token/deliverable overlap',
      };
    }).sort((a, b) => b.similarity_score - a.similarity_score);

    const top = candidates[0];
    const matched = top && top.similarity_score >= 0.16 ? working.find((c) => c.id === top.commitment_id) || null : null;

    let changeType = 'No commitment change';
    let affectedId: string | null = null;
    let reviewReason: ReviewItem['reason_category'] | null = null;

    if (['Explicit commitment', 'Implicit or uncertain commitment', 'Proposal'].includes(speechAct)) {
      const cid = uid();
      const code = `CMT-${codeCounter++}`;
      const status: Commitment['status'] =
        speechAct === 'Explicit commitment' ? 'active' : speechAct === 'Proposal' ? 'proposed' : 'unresolved';
      const cm: Commitment = {
        id: cid,
        commitment_code: code,
        workspace_id: 'ws-demo-001',
        task: deliverables[0] ? deliverables[0] : norm.slice(0, 90),
        deliverables: deliverables.length ? deliverables : [norm.slice(0, 75)],
        owner,
        deadline,
        status,
        confidence: conf,
        similarity_score: null,
        original_language: lang,
        supporting_message_id: msgId,
        supporting_quote: orig,
        ambiguity_note: uncertainty,
        is_archived: false,
        created_at: now,
        updated_at: now,
      };
      working.push(cm);
      created.push(cm);
      affectedId = cid;
      changeType = 'New commitment';
      events.push({
        id: uid(),
        commitment_id: cid,
        message_id: msgId,
        event_type: 'created',
        previous_state: null,
        new_state: { owner, deadline, status },
        evidence_text: orig,
        speaker,
        confidence: conf,
        explanation: `Extracted from ${lang.toUpperCase()} ${speechAct.toLowerCase()}.`,
        actor_type: 'nlp_engine',
        created_at: now,
      });
      if (conf < 0.75 || deadline === 'Unspecified') {
        reviewReason = conf < 0.75 ? 'low_confidence' : 'ambiguous_reference';
      }
    } else if (speechAct === 'Acceptance' && matched) {
      affectedId = matched.id;
      const prev = matched.status;
      matched.status = 'active';
      changeType = 'Acceptance';
      events.push({
        id: uid(),
        commitment_id: matched.id,
        message_id: msgId,
        event_type: 'accepted',
        previous_state: { status: prev },
        new_state: { status: 'active' },
        evidence_text: orig,
        speaker,
        confidence: conf,
        similarity_score: top.similarity_score,
        explanation: `${speaker} confirmed commitment ${matched.commitment_code}.`,
        actor_type: 'nlp_engine',
        created_at: now,
      });
    } else if (speechAct === 'Modification' && matched) {
      affectedId = matched.id;
      const prev = { owner: matched.owner, deadline: matched.deadline, status: matched.status };
      if (reassignMatch) {
        matched.owner = owner;
        matched.status = 'modified';
        changeType = 'Owner reassignment';
      } else if (deadline !== 'Unspecified' && deadline !== matched.deadline) {
        matched.deadline = deadline;
        matched.status = 'modified';
        changeType = 'Deadline modification';
      } else {
        matched.status = 'modified';
        changeType = 'Scope modification';
      }
      events.push({
        id: uid(),
        commitment_id: matched.id,
        message_id: msgId,
        event_type: reassignMatch ? 'owner_reassigned' : 'deadline_modified',
        previous_state: prev,
        new_state: { owner: matched.owner, deadline: matched.deadline, status: matched.status },
        evidence_text: orig,
        speaker,
        confidence: conf,
        similarity_score: top.similarity_score,
        explanation: `${changeType} detected from conversation update.`,
        actor_type: 'nlp_engine',
        created_at: now,
      });
    } else if (speechAct === 'Completion' && matched) {
      affectedId = matched.id;
      const prev = matched.status;
      matched.status = 'completed';
      changeType = 'Completion';
      events.push({
        id: uid(),
        commitment_id: matched.id,
        message_id: msgId,
        event_type: 'completed',
        previous_state: { status: prev },
        new_state: { status: 'completed' },
        evidence_text: orig,
        speaker,
        confidence: conf,
        similarity_score: top.similarity_score,
        explanation: 'Confirmed completion evidence detected.',
        actor_type: 'nlp_engine',
        created_at: now,
      });
    } else if (speechAct === 'Cancellation' && matched) {
      affectedId = matched.id;
      const prev = matched.status;
      matched.status = 'cancelled';
      changeType = 'Cancellation';
      events.push({
        id: uid(),
        commitment_id: matched.id,
        message_id: msgId,
        event_type: 'cancelled',
        previous_state: { status: prev },
        new_state: { status: 'cancelled' },
        evidence_text: orig,
        speaker,
        confidence: conf,
        similarity_score: top.similarity_score,
        explanation: 'Explicit cancellation detected.',
        actor_type: 'nlp_engine',
        created_at: now,
      });
    }

    if (reviewReason || uncertainty) {
      reviews.push({
        id: uid(),
        workspace_id: 'ws-demo-001',
        conversation_id: '',
        message_id: msgId,
        commitment_id: affectedId || undefined,
        reason_category: reviewReason || 'low_confidence',
        summary: `${speechAct}: ${orig.slice(0, 72)}`,
        original_text: orig,
        normalized_text: norm,
        proposed_action: { explanation: uncertainty || 'Requires human review before confirming.' },
        candidate_commitments: candidates.slice(0, 3),
        confidence: conf,
        status: 'pending',
        created_at: now,
      });
    }

    analyses.push({
      message_id: msgId,
      sequence_index: idx,
      speaker,
      message_timestamp: m.message_timestamp || now,
      original_text: orig,
      normalized_text: norm,
      detected_language: lang,
      speech_act: speechAct,
      classification_confidence: conf,
      entities,
      matching: {
        matched_commitment_id: matched ? matched.id : null,
        matched_commitment_code: matched ? matched.commitment_code : null,
        similarity_score: top ? top.similarity_score : 0,
        matching_evidence: top ? top.evidence : 'No prior commitments to match.',
        candidate_matches: candidates.slice(0, 3),
        note: 'Similarity score reflects lexical/entity overlap, not probability of correctness.',
      },
      change_type: changeType,
      affected_commitment_id: affectedId,
      uncertainty_explanation: uncertainty,
      requires_review: Boolean(reviewReason || uncertainty),
    });
  });

  return {
    is_demo_mode: true,
    engine_version: 'Client Deterministic Fallback (Demo Mode — Start FastAPI backend for live Scikit-Learn NLP)',
    message_analyses: analyses,
    commitments: working,
    created_commitments: created,
    events,
    review_items: reviews,
  };
}

function buildSeedStore(): LocalStore {
  const now = new Date().toISOString();
  const wsId = 'ws-demo-001';
  const projects: Project[] = [
    { id: 'proj-core-web', workspace_id: wsId, name: 'Core Web Launch', code: 'WEB-Q4', description: 'Marketing & product web surface rollout', status: 'active', created_at: now },
    { id: 'proj-api-pay', workspace_id: wsId, name: 'API & Payments', code: 'API-PAY', description: 'Webhook, billing, and invoice generation pipeline', status: 'active', created_at: now },
    { id: 'proj-mobile', workspace_id: wsId, name: 'Mobile Onboarding', code: 'MOB-ONB', description: 'Multilingual onboarding & QA suite', status: 'active', created_at: now },
  ];

  const workspace: Workspace = {
    id: wsId,
    name: 'PromiseTrace Demo Workspace',
    slug: 'promisetrace-demo',
    description: 'Synthetic multilingual example workspace demonstrating English, Hindi, and Hinglish commitment tracking.',
    is_demo: true,
    owner_id: 'user-demo-lead',
    created_at: now,
    members: [
      { id: 'm1', workspace_id: wsId, user_id: 'user-demo-lead', email: 'arjun@promisetrace.ai', full_name: 'Arjun Mehta', role: 'owner', joined_at: now },
      { id: 'm2', workspace_id: wsId, user_id: 'user-priya', email: 'priya@promisetrace.ai', full_name: 'Priya Nair', role: 'admin', joined_at: now },
      { id: 'm3', workspace_id: wsId, user_id: 'user-rohan', email: 'rohan@promisetrace.ai', full_name: 'Rohan Kapoor', role: 'reviewer', joined_at: now },
      { id: 'm4', workspace_id: wsId, user_id: 'user-neha', email: 'neha@promisetrace.ai', full_name: 'Neha Verma', role: 'member', joined_at: now },
    ],
    projects,
  };

  const samples = [
    {
      id: 'conv-sample-1',
      project_id: 'proj-core-web',
      project_name: 'Core Web Launch',
      title: 'Sample 1: Task Assignment & Acceptance (EN + Hinglish)',
      lang: 'hinglish' as const,
      msgs: [
        { speaker: 'Arjun', original_text: 'Priya, can you take ownership of the landing page hero and pricing section this sprint?', message_timestamp: '2026-12-10T09:15:00Z' },
        { speaker: 'Priya', original_text: 'Frontend mera hai, Friday tak ready kar dunga.', message_timestamp: '2026-12-10T09:17:00Z' },
        { speaker: 'Arjun', original_text: 'Sounds good, works for me. Let us lock Friday 5 PM.', message_timestamp: '2026-12-10T09:18:30Z' },
        { speaker: 'Rohan', original_text: 'Haan, kal tak kar dunga analytics event hookup bhi.', message_timestamp: '2026-12-10T09:20:00Z' },
      ],
    },
    {
      id: 'conv-sample-2',
      project_id: 'proj-api-pay',
      project_name: 'API & Payments',
      title: 'Sample 2: Deadline Change & Deliverable Split (EN + Hinglish)',
      lang: 'mixed' as const,
      msgs: [
        { speaker: 'Rohan', original_text: "I'll finish the homepage integration and billing webhook by Friday.", message_timestamp: '2026-12-11T10:00:00Z' },
        { speaker: 'Neha', original_text: 'Great, please also check invoice PDF exports.', message_timestamp: '2026-12-11T10:05:00Z' },
        { speaker: 'Rohan', original_text: 'Actually Thursday ko basic version bhejunga, and full billing webhook needs until Monday.', message_timestamp: '2026-12-12T14:20:00Z' },
        { speaker: 'Neha', original_text: 'Abhi complete nahi hua, Monday tak ho jayega?', message_timestamp: '2026-12-13T11:10:00Z' },
        { speaker: 'Rohan', original_text: 'Main shayad next week kar paunga edge-case retries.', message_timestamp: '2026-12-13T11:14:00Z' },
      ],
    },
    {
      id: 'conv-sample-3',
      project_id: 'proj-mobile',
      project_name: 'Mobile Onboarding',
      title: 'Sample 3: Cancellation & Reassignment (EN + Hindi + Hinglish)',
      lang: 'mixed' as const,
      msgs: [
        { speaker: 'Neha', original_text: 'I will build the legacy XML importer script by Wednesday.', message_timestamp: '2026-12-13T09:00:00Z' },
        { speaker: 'Arjun', original_text: 'Ye task cancel kar dete hain, customers moved to JSON.', message_timestamp: '2026-12-13T16:30:00Z' },
        { speaker: 'Priya', original_text: "I'll handle the mobile QA checklist by Thursday.", message_timestamp: '2026-12-14T08:45:00Z' },
        { speaker: 'Priya', original_text: 'Actually, Neha will take over the mobile QA checklist instead of me.', message_timestamp: '2026-12-14T15:10:00Z' },
        { speaker: 'Neha', original_text: 'Mobile QA checklist complete ho gaya hai.', message_timestamp: '2026-12-15T10:00:00Z' },
      ],
    },
  ];

  const conversations: Conversation[] = [];
  const messagesByConv: Record<string, MessageAnalysis[]> = {};
  let commitments: Commitment[] = [];
  let events: CommitmentEvent[] = [];
  let reviews: ReviewItem[] = [];

  samples.forEach((s) => {
    const res = analyzeLocalConversation(s.msgs, [], s.project_name);
    res.commitments.forEach((c) => {
      c.project_id = s.project_id;
      c.project_name = s.project_name;
      c.conversation_id = s.id;
      c.conversation_title = s.title;
      c.commitment_code = `CMT-${101 + commitments.length}`;
      commitments.push(c);
    });
    res.events.forEach((e) => {
      e.conversation_id = s.id;
      events.push(e);
    });
    res.review_items.forEach((r) => {
      r.conversation_id = s.id;
      r.conversation_title = s.title;
      reviews.push(r);
    });
    messagesByConv[s.id] = res.message_analyses;
    conversations.push({
      id: s.id,
      workspace_id: wsId,
      project_id: s.project_id,
      project_name: s.project_name,
      title: s.title,
      source_type: 'sample',
      original_language: s.lang,
      participants: Array.from(new Set(s.msgs.map((m) => m.speaker))),
      message_count: s.msgs.length,
      analysis_status: res.review_items.length ? 'needs_review' : 'analyzed',
      commitments_detected: res.commitments.length,
      is_synthetic: true,
      created_at: now,
    });
  });

  const experiments: ModelExperiment[] = [
    { id: 'exp-base-a', workspace_id: wsId, name: 'Baseline A: TF-IDF + Logistic Regression', config_key: 'baseline_a', description: 'Raw surface TF-IDF n-grams with Logistic Regression without Hinglish normalization.', dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)', status: 'not_evaluated', created_at: now, latest_result: null },
    { id: 'exp-base-b', workspace_id: wsId, name: 'Baseline B: Normalized Cosine Matching', config_key: 'baseline_b', description: 'Normalized TF-IDF cosine nearest-neighbor matching without state tracking.', dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)', status: 'not_evaluated', created_at: now, latest_result: null },
    { id: 'exp-prop', workspace_id: wsId, name: 'Proposed: Speech-Act + Semantic Matching + State Tracker', config_key: 'proposed', description: 'Full PromiseTrace pipeline combining multilingual normalization, calibrated speech-act classification, entity matching, and drift state tracking.', dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)', status: 'not_evaluated', created_at: now, latest_result: null },
    { id: 'exp-abl-a', workspace_id: wsId, name: 'Ablation A: Proposed w/o Speech-Act Classifier', config_key: 'ablation_a', description: 'Removes supervised speech-act classifier and relies on surface lexicon triggers.', dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)', status: 'not_evaluated', created_at: now, latest_result: null },
    { id: 'exp-abl-b', workspace_id: wsId, name: 'Ablation B: Proposed w/o Conversational History', config_key: 'ablation_b', description: 'Single-turn analysis without cross-message commitment linking or state memory.', dataset_split: 'synthetic-multilingual-v1 (train:55 / test:12)', status: 'not_evaluated', created_at: now, latest_result: null },
  ];

  const notifications: AppNotification[] = [
    { id: 'n1', workspace_id: wsId, category: 'deadline_drift', title: 'Deadline Drift Detected', body: 'Rohan shifted billing webhook from Friday to Monday in Sample 2.', link_path: '/commitments', is_read: false, created_at: now },
    { id: 'n2', workspace_id: wsId, category: 'review_needed', title: 'Ambiguous Commitment Flagged', body: '"Main shayad next week kar paunga" queued for human review.', link_path: '/review', is_read: false, created_at: now },
    { id: 'n3', workspace_id: wsId, category: 'cancelled', title: 'Task Explicitly Cancelled', body: 'Legacy XML importer task cancelled by Arjun.', link_path: '/commitments', is_read: false, created_at: now },
  ];

  return { workspaces: [workspace], conversations, messagesByConv, commitments, events, reviews, experiments, notifications, feedback: [] };
}

export function getLocalStore(): LocalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalStore;
  } catch {
    // ignore corrupt storage
  }
  const seeded = buildSeedStore();
  saveLocalStore(seeded);
  return seeded;
}

export function saveLocalStore(store: LocalStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function getLocalAnalytics(workspaceId: string): AnalyticsSummary {
  const store = getLocalStore();
  const convs = store.conversations.filter((c) => c.workspace_id === workspaceId);
  const commits = store.commitments.filter((c) => c.workspace_id === workspaceId && !c.is_archived);
  const revs = store.reviews.filter((r) => r.workspace_id === workspaceId);
  const msgs = convs.flatMap((c) => store.messagesByConv[c.id] || []);

  const statusMap: Record<string, number> = {};
  commits.forEach((c) => { statusMap[c.status] = (statusMap[c.status] || 0) + 1; });

  const langMap: Record<string, number> = {};
  const saMap: Record<string, number> = {};
  msgs.forEach((m) => {
    langMap[m.detected_language.toUpperCase()] = (langMap[m.detected_language.toUpperCase()] || 0) + 1;
    saMap[m.speech_act] = (saMap[m.speech_act] || 0) + 1;
  });

  const commitIds = new Set(commits.map((c) => c.id));
  const recentActivity = store.events
    .filter((e) => commitIds.has(e.commitment_id))
    .slice(-15)
    .reverse()
    .map((e) => {
      const cm = commits.find((c) => c.id === e.commitment_id);
      return { ...e, commitment_code: cm?.commitment_code, task: cm?.task };
    });

  const pendingReviews = revs.filter((r) => r.status === 'pending').length;

  return {
    metrics: {
      total_conversations: convs.length,
      total_commitments: commits.length,
      active_commitments: statusMap.active || 0,
      completed_commitments: statusMap.completed || 0,
      modified_commitments: statusMap.modified || 0,
      cancelled_commitments: statusMap.cancelled || 0,
      unresolved_commitments: (statusMap.unresolved || 0) + (statusMap.proposed || 0),
      pending_reviews: pendingReviews,
      resolved_reviews: revs.length - pendingReviews,
    },
    status_distribution: Object.entries(statusMap).map(([name, value]) => ({ name, value })),
    language_distribution: Object.entries(langMap).map(([name, value]) => ({ name, value })),
    speech_act_distribution: Object.entries(saMap).map(([name, value]) => ({ name, value })),
    recent_activity: recentActivity,
  };
}
