import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  GitBranch,
  MessageSquareText,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Commitment, CommitmentEvent, ReviewItem } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfidenceBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { formatTimestamp } from '@/lib/utils';

export function CommitmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { pushToast } = useWorkspace();

  const [commitment, setCommitment] = useState<Commitment | null>(null);
  const [events, setEvents] = useState<CommitmentEvent[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newDeadline, setNewDeadline] = useState('');
  const [newOwner, setNewOwner] = useState('');

  const loadDetail = useCallback(async () => {
    if (!id) return;
    const res = await api.getCommitmentDetail(id);
    setCommitment(res.commitment);
    setEvents(res.events);
    setReviews(res.reviews);
    setMessages(res.conversation_messages);
    setNewDeadline(res.commitment.deadline);
    setNewOwner(res.commitment.owner);
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAction = async (
    action: 'complete' | 'cancel' | 'expire' | 'reassign' | 'update_deadline',
  ) => {
    if (!commitment) return;
    await api.resolveCommitment({
      commitment_id: commitment.id,
      action,
      new_owner: action === 'reassign' ? newOwner : undefined,
      new_deadline: action === 'update_deadline' ? newDeadline : undefined,
      evidence_text: `Resolved via Commitment Detail (${action})`,
    });
    await loadDetail();
    pushToast({ title: 'Commitment state updated', description: `Recorded '${action}' event in timeline.`, variant: 'success' });
  };

  if (!commitment) {
    return (
      <div className="py-16 text-center text-sm text-[#A1A1AA]">
        Loading commitment history...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/commitments">
            <Button size="sm" variant="secondary">
              <ArrowLeft className="h-4 w-4" /> Ledger
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-[#FFD600]">{commitment.commitment_code}</span>
              <StatusBadge status={commitment.status} />
              <ConfidenceBadge confidence={commitment.confidence} />
            </div>
            <h1 className="mt-1 text-2xl font-bold">{commitment.task}</h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={() => handleAction('complete')}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Completion
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleAction('expire')}>
            <Clock className="h-3.5 w-3.5" /> Mark Expired
          </Button>
          <Button size="sm" variant="danger" onClick={() => handleAction('cancel')}>
            <XCircle className="h-3.5 w-3.5" /> Cancel
          </Button>
        </div>
      </div>

      {/* Metadata & Drift Controls */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold">Current Commitment State & Deliverables</h2>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-xl border border-[#292929] bg-[#111111] p-3">
              <span className="text-xs text-[#A1A1AA]">Current Owner</span>
              <p className="mt-1 font-semibold">{commitment.owner}</p>
            </div>
            <div className="rounded-xl border border-[#292929] bg-[#111111] p-3">
              <span className="text-xs text-[#A1A1AA]">Current Deadline</span>
              <p className="mt-1 font-mono font-semibold text-[#FFD600]">{commitment.deadline}</p>
            </div>
            <div className="rounded-xl border border-[#292929] bg-[#111111] p-3">
              <span className="text-xs text-[#A1A1AA]">Project & Language</span>
              <p className="mt-1 font-medium">
                {commitment.project_name || 'Unassigned'} · <span className="font-mono uppercase">{commitment.original_language}</span>
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#A1A1AA] mb-1.5">Deliverables</p>
            <div className="flex flex-wrap gap-2">
              {commitment.deliverables.map((d, i) => (
                <span key={i} className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-1 text-xs">{d}</span>
              ))}
            </div>
          </div>

          {commitment.supporting_quote && (
            <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
              <p className="font-mono text-[11px] uppercase text-[#FFD600]">Supporting Evidence Quote (Original Preserved)</p>
              <p className="mt-1 text-sm text-[#F5F5F5]">"{commitment.supporting_quote}"</p>
            </div>
          )}

          {commitment.conversation_id && (
            <Link
              to={`/analyze?conversation=${encodeURIComponent(commitment.conversation_id)}`}
              className="inline-flex items-center gap-2 text-xs text-[#FFD600] hover:underline"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Inspect Source Conversation: {commitment.conversation_title || commitment.conversation_id.slice(0, 12)} →
            </Link>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Drift & Assignment Controls</h2>
          <div>
            <label htmlFor="dt-deadline" className="block text-xs text-[#A1A1AA] mb-1">Update Deadline</label>
            <div className="flex gap-2">
              <input
                id="dt-deadline"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="flex-1 rounded-lg border border-[#292929] bg-[#111111] px-3 py-1.5 text-sm text-[#F5F5F5]"
              />
              <Button size="sm" variant="secondary" onClick={() => handleAction('update_deadline')}>
                <Edit3 className="h-3.5 w-3.5" /> Shift
              </Button>
            </div>
          </div>

          <div>
            <label htmlFor="dt-owner" className="block text-xs text-[#A1A1AA] mb-1">Reassign Owner</label>
            <div className="flex gap-2">
              <input
                id="dt-owner"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="flex-1 rounded-lg border border-[#292929] bg-[#111111] px-3 py-1.5 text-sm text-[#F5F5F5]"
              />
              <Button size="sm" variant="secondary" onClick={() => handleAction('reassign')}>
                Reassign
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Visual Chronological State Transition Timeline */}
      <Card>
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
          <h2 className="text-base font-semibold">Chronological State Transition & Drift Timeline</h2>
        </div>

        <div className="mt-5 space-y-4 border-l-2 border-[#FFD600]/40 pl-5">
          {events.map((ev) => (
            <div key={ev.id} className="relative rounded-xl border border-[#292929] bg-[#111111] p-4">
              <span
                aria-hidden="true"
                className="absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-[#080808] bg-[#FFD600]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#FFD600]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#FFD600]">
                    {ev.event_type}
                  </span>
                  <span className="text-xs text-[#A1A1AA]">
                    by <strong className="text-[#F5F5F5]">{ev.speaker || ev.actor_type}</strong>
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#71717A]">{formatTimestamp(ev.created_at)}</span>
              </div>

              {ev.explanation && <p className="mt-2 text-sm text-[#F5F5F5]">{ev.explanation}</p>}
              <p className="mt-1 text-xs text-[#A1A1AA]">Evidence: "{ev.evidence_text}"</p>

              {(ev.previous_state || ev.new_state) && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 font-mono text-[11px]">
                  {ev.previous_state && (
                    <div className="rounded-lg border border-[#292929] bg-[#171717] p-2 text-[#A1A1AA]">
                      <span className="block text-[10px] uppercase text-[#71717A]">Previous Values</span>
                      {JSON.stringify(ev.previous_state)}
                    </div>
                  )}
                  {ev.new_state && (
                    <div className="rounded-lg border border-[#FFD600]/25 bg-[#191811] p-2 text-[#F5F5F5]">
                      <span className="block text-[10px] uppercase text-[#FFD600]">New Values</span>
                      {JSON.stringify(ev.new_state)}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Human Review & Source Messages */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold">Human Review History ({reviews.length})</h2>
          <div className="mt-3 space-y-2">
            {reviews.length === 0 ? (
              <p className="text-xs text-[#A1A1AA] py-4">No review items linked to this commitment.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#292929] bg-[#111111] p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="font-mono text-[#FFD600]">{r.reason_category}</span>
                    <span className="uppercase">{r.status}</span>
                  </div>
                  <p className="mt-1 text-[#F5F5F5]">{r.original_text}</p>
                  {r.reviewer_notes && <p className="mt-1 text-[#A1A1AA]">Note: {r.reviewer_notes}</p>}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold">Source Conversation Transcript ({messages.length})</h2>
          <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-[#A1A1AA] py-4">Manually created commitment without source transcript.</p>
            ) : (
              messages.map((m, i) => (
                <div key={m.id || i} className="rounded-xl border border-[#292929] bg-[#111111] p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#F5F5F5]">{m.speaker}</span>
                    <span className="font-mono text-[#FFD600]">{m.speech_act}</span>
                  </div>
                  <p className="mt-1 text-[#F5F5F5]">{m.original_text}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
