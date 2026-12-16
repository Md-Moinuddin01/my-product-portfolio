import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Edit3,
  GitMerge,
  Split,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Commitment, ReviewItem } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfidenceBadge } from '@/components/ui/StatusBadge';
import { ModalDialog } from '@/components/ui/Dialog';
import { formatTimestamp } from '@/lib/utils';

export function ReviewPage() {
  const { activeWorkspace, pushToast } = useWorkspace();
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [selected, setSelected] = useState<ReviewItem | null>(null);

  const [editModal, setEditModal] = useState<ReviewItem | null>(null);
  const [editTask, setEditTask] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    const [revs, cms] = await Promise.all([
      api.listReviews(activeWorkspace.id),
      api.listCommitments(activeWorkspace.id),
    ]);
    setItems(revs);
    setCommitments(cms);
    if (revs.length > 0 && !selected) {
      setSelected(revs.find((r) => r.status === 'pending') || revs[0]);
    }
  }, [activeWorkspace, selected]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = items.filter((r) => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchReason = reasonFilter === 'all' || r.reason_category === reasonFilter;
    return matchStatus && matchReason;
  });

  const pendingCount = items.filter((r) => r.status === 'pending').length;
  const resolvedCount = items.length - pendingCount;

  const handleDecision = async (
    item: ReviewItem,
    decision: 'approved' | 'rejected' | 'split' | 'resolved',
  ) => {
    await api.submitReview({
      review_item_id: item.id,
      decision,
      reviewer_notes: `Reviewer marked ${decision} in Human Review Center.`,
    });
    pushToast({ title: `Review ${decision}`, description: item.summary, variant: decision === 'rejected' ? 'warning' : 'success' });
    setSelected(null);
    await loadData();
  };

  const openEditOrMerge = (item: ReviewItem) => {
    const linked = commitments.find((c) => c.id === item.commitment_id);
    setEditModal(item);
    setEditTask(linked?.task || item.normalized_text || item.original_text);
    setEditOwner(linked?.owner || '');
    setEditDeadline(linked?.deadline || 'Unspecified');
    setMergeTargetId(item.candidate_commitments[0]?.commitment_id || '');
    setNotes('');
  };

  const handleSaveModal = async (decision: 'edited' | 'merged') => {
    if (!editModal) return;
    await api.submitReview({
      review_item_id: editModal.id,
      decision,
      edited_task: editTask,
      edited_owner: editOwner,
      edited_deadline: editDeadline,
      linked_commitment_id: decision === 'merged' && mergeTargetId ? mergeTargetId : editModal.commitment_id,
      reviewer_notes: notes || `Reviewer ${decision} item.`,
    });
    setEditModal(null);
    setSelected(null);
    await loadData();
    pushToast({ title: `Review ${decision}`, description: 'Ledger and audit history updated.', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Human Review Center</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Uncertain predictions are never silently confirmed. Inspect evidence and resolve edge cases here.
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-3.5 py-2">
            <span className="text-[#A1A1AA]">Pending Queue: </span>
            <strong className="font-mono text-[#F59E0B]">{pendingCount}</strong>
          </div>
          <div className="rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 px-3.5 py-2">
            <span className="text-[#A1A1AA]">Resolved: </span>
            <strong className="font-mono text-[#22C55E]">{resolvedCount}</strong>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {(['pending', 'all', 'approved', 'edited', 'rejected', 'merged', 'split'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === st ? 'bg-[#FFD600] text-[#080808]' : 'bg-[#111111] text-[#A1A1AA] hover:text-[#F5F5F5]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter by uncertainty reason"
          value={reasonFilter}
          onChange={(e) => setReasonFilter(e.target.value)}
          className="ml-auto rounded-lg border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs text-[#F5F5F5]"
        >
          <option value="all">All Uncertainty Types</option>
          <option value="low_confidence">Low Confidence</option>
          <option value="ambiguous_reference">Ambiguous Reference</option>
          <option value="conflicting_deadline">Conflicting Deadlines</option>
          <option value="multiple_candidates">Multiple Candidate Matches</option>
          <option value="missing_owner">Missing Owner</option>
          <option value="unclear_completion">Unclear Completion</option>
        </select>
      </Card>

      {/* Inbox Split Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-3 space-y-2 max-h-[600px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#A1A1AA]">
              No review items in this filter.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                  selected?.id === item.id
                    ? 'border-[#FFD600]/65 bg-[#FFD600]/8'
                    : 'border-[#292929] bg-[#111111] hover:border-[#3A3A3A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-[#F59E0B]">
                    {item.reason_category}
                  </span>
                  <ConfidenceBadge confidence={item.confidence} label="Conf" />
                </div>
                <p className="mt-2 text-sm font-medium text-[#F5F5F5] line-clamp-2">{item.original_text}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#71717A]">
                  <span>Status: <strong className="text-[#F5F5F5] uppercase">{item.status}</strong></span>
                  <span className="font-mono">{formatTimestamp(item.created_at)}</span>
                </div>
              </button>
            ))
          )}
        </Card>

        <Card className="lg:col-span-7">
          {!selected ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
              <AlertTriangle className="h-8 w-8 text-[#F59E0B]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#A1A1AA]">Select an item from the review inbox to inspect and resolve.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292929] pb-4">
                <div>
                  <span className="rounded-md bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-xs text-[#F59E0B]">
                    {selected.reason_category}
                  </span>
                  <h2 className="mt-2 text-lg font-semibold">{selected.summary}</h2>
                  {selected.conversation_title && (
                    <Link to={`/analyze?conversation=${encodeURIComponent(selected.conversation_id)}`} className="mt-1 inline-block text-xs text-[#FFD600] hover:underline">
                      Source: {selected.conversation_title} →
                    </Link>
                  )}
                </div>
                <ConfidenceBadge confidence={selected.confidence} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                  <p className="font-mono text-[10px] uppercase text-[#FFD600]">Original Text (Preserved)</p>
                  <p className="mt-1 text-sm text-[#F5F5F5]">"{selected.original_text}"</p>
                </div>
                <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                  <p className="font-mono text-[10px] uppercase text-[#A1A1AA]">Normalized Text</p>
                  <p className="mt-1 font-mono text-xs text-[#A1A1AA]">"{selected.normalized_text || selected.original_text}"</p>
                </div>
              </div>

              <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3.5 text-xs">
                <p className="font-semibold text-[#F59E0B]">Uncertainty Explanation</p>
                <p className="mt-1 text-[#F5F5F5]">
                  {selected.proposed_action?.explanation || 'Low confidence or ambiguous commitment reference requires verification.'}
                </p>
              </div>

              {selected.candidate_commitments.length > 0 && (
                <div className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                  <p className="font-mono text-[11px] uppercase text-[#A1A1AA] mb-2">Candidate Commitment Matches</p>
                  <div className="space-y-2">
                    {selected.candidate_commitments.map((c) => (
                      <div key={c.commitment_id} className="flex items-center justify-between text-xs border-b border-[#222222] pb-1.5 last:border-none last:pb-0">
                        <span>
                          <strong className="font-mono text-[#FFD600]">{c.commitment_code}</strong> · {c.task} ({c.owner})
                        </span>
                        <span className="font-mono text-[#A1A1AA]">sim {c.similarity_score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-[#292929] pt-4">
                <Button size="sm" variant="primary" onClick={() => handleDecision(selected, 'approved')}>
                  <Check className="h-3.5 w-3.5" /> Approve
                </Button>
                <Button size="sm" variant="secondary" onClick={() => openEditOrMerge(selected)}>
                  <Edit3 className="h-3.5 w-3.5" /> Edit / Merge
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleDecision(selected, 'split')}>
                  <Split className="h-3.5 w-3.5" /> Split Deliverables
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleDecision(selected, 'rejected')}>
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Edit / Merge Modal */}
      <ModalDialog open={Boolean(editModal)} onClose={() => setEditModal(null)} title="Edit or Merge Review Item">
        <div className="space-y-4">
          <div>
            <label htmlFor="rv-task" className="block text-xs text-[#A1A1AA] mb-1">Resolved Task</label>
            <input id="rv-task" autoFocus value={editTask} onChange={(e) => setEditTask(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rv-owner" className="block text-xs text-[#A1A1AA] mb-1">Owner</label>
              <input id="rv-owner" value={editOwner} onChange={(e) => setEditOwner(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
            <div>
              <label htmlFor="rv-deadline" className="block text-xs text-[#A1A1AA] mb-1">Deadline</label>
              <input id="rv-deadline" value={editDeadline} onChange={(e) => setEditDeadline(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
          </div>
          <div>
            <label htmlFor="rv-merge" className="block text-xs text-[#A1A1AA] mb-1">Merge into Commitment (optional)</label>
            <select id="rv-merge" value={mergeTargetId} onChange={(e) => setMergeTargetId(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
              <option value="">Keep current commitment</option>
              {commitments.map((c) => <option key={c.id} value={c.id}>{c.commitment_code} — {c.task}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rv-notes" className="block text-xs text-[#A1A1AA] mb-1">Reviewer Notes</label>
            <input id="rv-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Audit explanation..." className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditModal(null)}>Cancel</Button>
            {mergeTargetId && (
              <Button variant="outline" onClick={() => handleSaveModal('merged')}>
                <GitMerge className="h-3.5 w-3.5" /> Merge
              </Button>
            )}
            <Button variant="primary" onClick={() => handleSaveModal('edited')}>Save Resolution</Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
