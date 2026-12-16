import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Cpu,
  Edit3,
  FileUp,
  GitBranch,
  Link2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { AnalyzeResponse, Commitment, LanguageCode, MessageAnalysis } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfidenceBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { ModalDialog } from '@/components/ui/Dialog';
import { parseConversationInput } from '@/lib/utils';

const SAMPLE_THREADS = [
  {
    label: 'Hinglish Deadline Drift + Split',
    title: 'Sprint Frontend & Webhook Sync',
    language: 'auto' as LanguageCode,
    text: [
      'Arjun: Priya, homepage aur billing webhook ka kya status hai?',
      "Priya: I'll finish the homepage by Friday.",
      'Rohan: Frontend API mera hai, Friday tak ready kar dunga.',
      'Priya: Actually, I need until Monday for the homepage.',
      'Rohan: Actually Thursday ko basic version bhejunga.',
      'Neha: Main shayad next week kar paunga QA automation.',
    ].join('\n'),
  },
  {
    label: 'Hindi & Hinglish Cancellation',
    title: 'Legacy XML Importer Review',
    language: 'auto' as LanguageCode,
    text: [
      'Neha: I will build the legacy XML importer script by Wednesday.',
      'Arjun: Ye task cancel kar dete hain, customers moved to JSON.',
      'Priya: Abhi complete nahi hua, Monday tak ho jayega.',
      'Rohan: मैं शुक्रवार तक रिपोर्ट पूरा कर दूँगा।',
    ].join('\n'),
  },
];

export function AnalyzePage() {
  const { activeWorkspace, backendMode, pushToast, refreshNotifications } = useWorkspace();
  const [searchParams] = useSearchParams();
  const convParam = searchParams.get('conversation');

  const [title, setTitle] = useState('Multilingual Team Standup');
  const [projectId, setProjectId] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('auto');
  const [rawText, setRawText] = useState(SAMPLE_THREADS[0].text);
  const [quickSpeaker, setQuickSpeaker] = useState('Priya');
  const [quickTimestamp, setQuickTimestamp] = useState(() => new Date().toISOString().slice(0, 16));
  const [quickMessage, setQuickMessage] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState(0);
  const [allCommitments, setAllCommitments] = useState<Commitment[]>([]);

  // Edit / Link modal for human review F
  const [editTarget, setEditTarget] = useState<{ msg: MessageAnalysis; commitment?: Commitment } | null>(null);
  const [editTask, setEditTask] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [linkCommitmentId, setLinkCommitmentId] = useState('');

  useEffect(() => {
    if (!activeWorkspace) return;
    api.listCommitments(activeWorkspace.id).then(setAllCommitments);
  }, [activeWorkspace, result]);

  useEffect(() => {
    if (!convParam) return;
    api.getConversationAnalysis(convParam).then((data) => {
      setTitle(data.conversation.title);
      setProjectId(data.conversation.project_id || '');
      setRawText(
        data.message_analyses
          .map((m) => `[${m.message_timestamp}] ${m.speaker}: ${m.original_text}`)
          .join('\n'),
      );
      setResult({
        conversation_id: data.conversation.id,
        is_demo_mode: backendMode === 'demo_fallback',
        engine_version: 'Stored Analysis Record',
        message_analyses: data.message_analyses,
        commitments: data.commitments,
        created_commitments: data.commitments,
        events: data.events,
        review_items: [],
      });
      setSelectedMsgIdx(0);
    }).catch(() => {});
  }, [convParam, backendMode]);

  const handleAddTurn = () => {
    if (!quickMessage.trim()) return;
    const line = `[${quickTimestamp}] ${quickSpeaker.trim() || 'Speaker'}: ${quickMessage.trim()}`;
    setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
    setQuickMessage('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(String(reader.result || ''));
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
      pushToast({ title: 'Transcript imported', description: `${file.name} loaded into editor.`, variant: 'info' });
    };
    reader.readAsText(file);
  };

  const handleAnalyze = async () => {
    if (!activeWorkspace) return;
    const parsed = parseConversationInput(rawText);
    if (!parsed.length) {
      pushToast({ title: 'Empty conversation', description: 'Add at least one message before analyzing.', variant: 'warning' });
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.analyzeConversation({
        workspace_id: activeWorkspace.id,
        project_id: projectId || activeWorkspace.projects[0]?.id || null,
        title: title.trim() || 'Analyzed Conversation',
        source_type: 'manual',
        language_hint: language,
        persist: true,
        messages: parsed,
      });
      setResult(res);
      setSelectedMsgIdx(0);
      await refreshNotifications();
      pushToast({
        title: 'NLP Analysis Complete',
        description: `${res.created_commitments.length} commitments & ${res.events.length} drift events extracted.`,
        variant: 'success',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const selectedMsg: MessageAnalysis | undefined = result?.message_analyses[selectedMsgIdx];
  const affectedCommitment = selectedMsg?.affected_commitment_id
    ? result?.commitments.find((c) => c.id === selectedMsg.affected_commitment_id)
    : undefined;

  const handleReviewAction = async (
    action: 'approve' | 'reject' | 'ambiguous',
    msg: MessageAnalysis,
  ) => {
    if (!msg.affected_commitment_id) {
      pushToast({ title: 'No linked commitment', description: 'Use Edit / Link to attach a commitment first.', variant: 'info' });
      return;
    }
    if (action === 'approve') {
      await api.resolveCommitment({ commitment_id: msg.affected_commitment_id, action: 'reactivate', evidence_text: msg.original_text });
      pushToast({ title: 'Approved', description: 'Commitment confirmed and audit event recorded.', variant: 'success' });
    } else if (action === 'reject') {
      await api.resolveCommitment({ commitment_id: msg.affected_commitment_id, action: 'cancel', evidence_text: `Rejected by reviewer: ${msg.original_text}` });
      pushToast({ title: 'Rejected', description: 'Commitment marked cancelled in audit history.', variant: 'warning' });
    } else {
      await api.updateCommitment(msg.affected_commitment_id, {
        status: 'unresolved',
        ambiguity_note: 'Marked ambiguous by human reviewer in Analysis Lab.',
        explanation: 'Marked ambiguous by human reviewer.',
      });
      pushToast({ title: 'Marked Ambiguous', description: 'Moved to unresolved status for follow-up.', variant: 'info' });
    }
    if (result?.conversation_id) {
      const refreshed = await api.getConversationAnalysis(result.conversation_id);
      setResult((prev) => (prev ? { ...prev, commitments: refreshed.commitments, events: refreshed.events } : prev));
    }
  };

  const openEditModal = (msg: MessageAnalysis) => {
    const cm = msg.affected_commitment_id
      ? result?.commitments.find((c) => c.id === msg.affected_commitment_id)
      : undefined;
    setEditTarget({ msg, commitment: cm });
    setEditTask(cm?.task || msg.normalized_text);
    setEditOwner(cm?.owner || msg.speaker);
    setEditDeadline(cm?.deadline || 'Unspecified');
    setLinkCommitmentId(cm?.id || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !activeWorkspace) return;
    const targetId = linkCommitmentId || editTarget.commitment?.id;
    if (targetId) {
      await api.updateCommitment(targetId, {
        task: editTask,
        owner: editOwner,
        deadline: editDeadline,
        status: 'modified',
        explanation: `Human edit/link from message: "${editTarget.msg.original_text}"`,
      });
      pushToast({ title: 'Commitment updated', description: 'Audit history updated with your changes.', variant: 'success' });
    } else {
      await api.createCommitment({
        workspace_id: activeWorkspace.id,
        project_id: projectId || activeWorkspace.projects[0]?.id || null,
        task: editTask,
        owner: editOwner,
        deadline: editDeadline,
        status: 'active',
        supporting_quote: editTarget.msg.original_text,
      });
      pushToast({ title: 'Commitment created', description: 'Linked new commitment from message.', variant: 'success' });
    }
    setEditTarget(null);
    if (result?.conversation_id) {
      const refreshed = await api.getConversationAnalysis(result.conversation_id);
      setResult((prev) => (prev ? { ...prev, commitments: refreshed.commitments, events: refreshed.events } : prev));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conversation Analysis Lab</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Extract speech acts, entities, commitment links, drift transitions, and explainable evidence across EN / HI / Hinglish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 font-mono text-xs ${
              backendMode === 'fastapi'
                ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
                : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
            }`}
          >
            {backendMode === 'fastapi' ? 'Live Python NLP Engine' : 'Demo Mode (Client Deterministic NLP)'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* LEFT PANEL: Conversation Input */}
        <Card className="xl:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">1. Conversation Input</h2>
            <div className="flex gap-1.5">
              {SAMPLE_THREADS.map((s, idx) => (
                <Button
                  key={s.label}
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setTitle(s.title);
                    setLanguage(s.language);
                    setRawText(s.text);
                    pushToast({ title: 'Sample loaded', description: s.label, variant: 'info' });
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />
                  Sample {idx + 1}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lab-title" className="block text-xs font-medium text-[#A1A1AA] mb-1">Conversation Title</label>
              <input
                id="lab-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="lab-lang" className="block text-xs font-medium text-[#A1A1AA] mb-1">Language Mode</label>
              <select
                id="lab-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              >
                <option value="auto">Auto (EN / HI / Hinglish)</option>
                <option value="en">English</option>
                <option value="hi">Hindi (Devanagari)</option>
                <option value="hinglish">Hinglish (Latin Script)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="lab-proj" className="block text-xs font-medium text-[#A1A1AA] mb-1">Project</label>
              <select
                id="lab-proj"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              >
                {(activeWorkspace?.projects || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>
            <div>
              <span className="block text-xs font-medium text-[#A1A1AA] mb-1">Import CSV / JSON / TXT</span>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#3A3A3A] bg-[#111111] px-3 py-2 text-xs text-[#A1A1AA] hover:border-[#FFD600]/50 hover:text-[#F5F5F5]">
                <FileUp className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />
                <span>Upload File</span>
                <input type="file" accept=".csv,.json,.txt" onChange={handleFileUpload} className="sr-only" />
              </label>
            </div>
          </div>

          {/* Quick Speaker & Timestamp turn builder */}
          <div className="rounded-xl border border-[#292929] bg-[#111111] p-3 space-y-2.5">
            <p className="text-xs font-medium text-[#A1A1AA]">Add Message with Speaker & Timestamp</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                aria-label="Speaker name"
                value={quickSpeaker}
                onChange={(e) => setQuickSpeaker(e.target.value)}
                placeholder="Speaker (e.g. Rohan)"
                className="rounded-lg border border-[#292929] bg-[#171717] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
              />
              <input
                aria-label="Message timestamp"
                type="datetime-local"
                value={quickTimestamp}
                onChange={(e) => setQuickTimestamp(e.target.value)}
                className="rounded-lg border border-[#292929] bg-[#171717] px-2.5 py-1.5 font-mono text-xs text-[#F5F5F5]"
              />
            </div>
            <div className="flex gap-2">
              <input
                aria-label="Message text"
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTurn())}
                placeholder="e.g. Haan, kal tak kar dunga."
                className="flex-1 rounded-lg border border-[#292929] bg-[#171717] px-2.5 py-1.5 text-xs text-[#F5F5F5]"
              />
              <Button size="sm" variant="secondary" onClick={handleAddTurn}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add
              </Button>
            </div>
          </div>

          <div>
            <label htmlFor="lab-editor" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Transcript Editor (Original Text Preserved)
            </label>
            <textarea
              id="lab-editor"
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="[2026-12-15T10:00] Speaker: Message..."
              className="w-full rounded-xl border border-[#292929] bg-[#0B0B0B] p-3.5 font-mono text-xs leading-relaxed text-[#F5F5F5] resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setRawText('');
                setResult(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </Button>
            <Button variant="primary" onClick={handleAnalyze} loading={analyzing}>
              <Cpu className="h-4 w-4" aria-hidden="true" />
              Analyze Conversation
            </Button>
          </div>
        </Card>

        {/* RIGHT PANEL: Analysis Output */}
        <div className="xl:col-span-7 space-y-5">
          {!result ? (
            <Card className="flex min-h-[520px] flex-col items-center justify-center text-center p-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FFD600]/30 bg-[#FFD600]/10">
                <Cpu className="h-7 w-7 text-[#FFD600]" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-semibold">Ready to Analyze Commitments & Drift</h2>
              <p className="mt-2 max-w-md text-sm text-[#A1A1AA]">
                Click <strong className="text-[#F5F5F5]">Analyze Conversation</strong> on the left to inspect speech-act
                classifications, extracted entities, commitment matching evidence, and lifecycle state transitions.
              </p>
            </Card>
          ) : (
            <>
              {/* Message Turn Selector */}
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">2. Turn-by-Turn NLP Trace</h2>
                    <p className="font-mono text-[11px] text-[#A1A1AA]">{result.engine_version}</p>
                  </div>
                  <span className="font-mono text-xs text-[#FFD600]">
                    {result.commitments.length} commitments · {result.events.length} state events
                  </span>
                </div>

                <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-1">
                  {result.message_analyses.map((m, idx) => (
                    <button
                      key={m.message_id}
                      type="button"
                      onClick={() => setSelectedMsgIdx(idx)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        idx === selectedMsgIdx
                          ? 'border-[#FFD600]/70 bg-[#FFD600]/8'
                          : 'border-[#292929] bg-[#111111] hover:border-[#3A3A3A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#71717A]">#{idx + 1}</span>
                          <span className="font-semibold text-[#F5F5F5]">{m.speaker}</span>
                          <span className="rounded bg-[#1D1D1D] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#FFD600]">
                            {m.detected_language}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md border border-[#292929] bg-[#171717] px-2 py-0.5 font-mono text-[11px] text-[#F5F5F5]">
                            {m.speech_act}
                          </span>
                          <ConfidenceBadge confidence={m.classification_confidence} label="Conf" />
                        </div>
                      </div>
                      <p className="mt-1.5 text-sm text-[#F5F5F5]">{m.original_text}</p>
                    </button>
                  ))}
                </div>
              </Card>

              {/* Detailed A-F Breakdown for Selected Message */}
              {selectedMsg && (
                <Card className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292929] pb-4">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-wider text-[#FFD600]">
                        Turn #{selectedMsg.sequence_index + 1} · {selectedMsg.speaker}
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#F5F5F5]">Original: "{selectedMsg.original_text}"</p>
                      <p className="mt-1 font-mono text-xs text-[#A1A1AA]">
                        Normalized: "{selectedMsg.normalized_text}"
                      </p>
                    </div>
                    <ConfidenceBadge confidence={selectedMsg.classification_confidence} label="Classification" />
                  </div>

                  {/* A & D: Speech-Act & Commitment Change */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                      <p className="font-mono text-[11px] uppercase text-[#A1A1AA]">A. Speech-Act Classification</p>
                      <p className="mt-1.5 text-base font-semibold text-[#FFD600]">{selectedMsg.speech_act}</p>
                      <p className="mt-1 text-xs text-[#A1A1AA]">Detected language: {selectedMsg.detected_language.toUpperCase()}</p>
                    </div>
                    <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                      <p className="font-mono text-[11px] uppercase text-[#A1A1AA]">D. Commitment Change / Drift</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <GitBranch className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
                        <span className="text-base font-semibold text-[#F5F5F5]">{selectedMsg.change_type}</span>
                      </div>
                      {affectedCommitment && (
                        <Link to={`/commitments/${affectedCommitment.id}`} className="mt-1 inline-block font-mono text-xs text-[#FFD600] hover:underline">
                          Linked: {affectedCommitment.commitment_code} ({affectedCommitment.status}) →
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* B: Entity Extraction */}
                  <div>
                    <p className="font-mono text-[11px] uppercase text-[#A1A1AA] mb-2">B. Entity Extraction</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedMsg.entities.length === 0 ? (
                        <span className="text-xs text-[#71717A]">No entities extracted for this message.</span>
                      ) : (
                        selectedMsg.entities.map((ent, i) => (
                          <div key={i} className="rounded-lg border border-[#292929] bg-[#111111] px-2.5 py-1.5 text-xs">
                            <span className="font-mono text-[10px] uppercase text-[#FFD600]">{ent.entity_type}: </span>
                            <span className="font-medium text-[#F5F5F5]">{ent.entity_value}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* C: Commitment Matching */}
                  <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[11px] uppercase text-[#A1A1AA]">C. Commitment Matching & Evidence</p>
                      <span className="font-mono text-xs text-[#F5F5F5]">
                        Similarity Score: <strong className="text-[#FFD600]">{selectedMsg.matching.similarity_score}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-[#F5F5F5]">
                      Matched Commitment:{' '}
                      <strong className="font-mono text-[#FFD600]">
                        {selectedMsg.matching.matched_commitment_code || selectedMsg.matching.matched_commitment_id?.slice(0, 8) || 'None (new / standalone)'}
                      </strong>
                    </p>
                    <p className="text-xs text-[#A1A1AA]">Evidence: {selectedMsg.matching.matching_evidence}</p>
                    <p className="font-mono text-[10px] text-[#71717A]">
                      Note: Similarity score measures lexical & entity overlap — not probability of correctness.
                    </p>
                    {selectedMsg.matching.candidate_matches?.length > 0 && (
                      <div className="pt-2 border-t border-[#222222] space-y-1">
                        <p className="font-mono text-[10px] uppercase text-[#71717A]">Alternative Candidate Matches</p>
                        {selectedMsg.matching.candidate_matches.map((cand) => (
                          <div key={cand.commitment_id} className="flex items-center justify-between text-xs text-[#A1A1AA]">
                            <span className="truncate">{cand.commitment_code} · {cand.task} ({cand.owner})</span>
                            <span className="font-mono text-[#F5F5F5]">{cand.similarity_score}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* E: Uncertainty & Explainability */}
                  {selectedMsg.uncertainty_explanation && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#F5F5F5]">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#F59E0B]">E. Uncertainty Explanation</p>
                        <p className="mt-0.5">{selectedMsg.uncertainty_explanation}</p>
                      </div>
                    </div>
                  )}

                  {/* F: Human Review Actions */}
                  <div className="border-t border-[#292929] pt-4">
                    <p className="font-mono text-[11px] uppercase text-[#A1A1AA] mb-2.5">F. Human Review & Audit Actions</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="primary" onClick={() => handleReviewAction('approve', selectedMsg)}>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleReviewAction('reject', selectedMsg)}>
                        <X className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEditModal(selectedMsg)}>
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" /> Edit / Link Commitment
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleReviewAction('ambiguous', selectedMsg)}>
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Mark Ambiguous
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Resulting Commitments Summary */}
              <Card>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">3. Extracted Commitments & Drift Events</h3>
                  <Link to="/commitments" className="text-xs text-[#FFD600] hover:underline">
                    Open Commitment Ledger →
                  </Link>
                </div>
                <div className="mt-3 space-y-2.5">
                  {result.commitments.map((c) => (
                    <Link
                      key={c.id}
                      to={`/commitments/${c.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#292929] bg-[#111111] p-3 hover:border-[#FFD600]/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#FFD600]">{c.commitment_code}</span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="mt-1 text-sm font-medium truncate">{c.task}</p>
                        <p className="mt-0.5 text-xs text-[#A1A1AA]">Owner: {c.owner} · Deadline: {c.deadline}</p>
                      </div>
                      <ConfidenceBadge confidence={c.confidence} />
                    </Link>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Edit / Link Commitment Modal */}
      <ModalDialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit or Link Commitment"
        description="Update extracted fields or link this message to an existing commitment."
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label htmlFor="edit-link" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              <Link2 className="inline h-3.5 w-3.5 mr-1" /> Link to Existing Commitment (optional)
            </label>
            <select
              id="edit-link"
              value={linkCommitmentId}
              onChange={(e) => setLinkCommitmentId(e.target.value)}
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            >
              <option value="">Create / Edit Standalone</option>
              {allCommitments.map((c) => (
                <option key={c.id} value={c.id}>{c.commitment_code} — {c.task} ({c.owner})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="edit-task" className="block text-xs font-medium text-[#A1A1AA] mb-1">Task</label>
            <input
              id="edit-task"
              required
              autoFocus
              value={editTask}
              onChange={(e) => setEditTask(e.target.value)}
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-owner" className="block text-xs font-medium text-[#A1A1AA] mb-1">Owner</label>
              <input
                id="edit-owner"
                required
                value={editOwner}
                onChange={(e) => setEditOwner(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="edit-deadline" className="block text-xs font-medium text-[#A1A1AA] mb-1">Deadline</label>
              <input
                id="edit-deadline"
                required
                value={editDeadline}
                onChange={(e) => setEditDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save to Ledger</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
