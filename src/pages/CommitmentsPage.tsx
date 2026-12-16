import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowUpDown,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Commitment, CommitmentStatus } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfidenceBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { ModalDialog } from '@/components/ui/Dialog';
import { exportToCsv, formatTimestamp } from '@/lib/utils';

type SortKey = 'commitment_code' | 'task' | 'owner' | 'deadline' | 'status' | 'confidence' | 'updated_at';

export function CommitmentsPage() {
  const { activeWorkspace, pushToast } = useWorkspace();
  const [searchParams] = useSearchParams();

  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [minConfidence, setMinConfidence] = useState(0);

  const [sortKey, setSortKey] = useState<SortKey>('updated_at');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('descending');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Commitment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Commitment | null>(null);

  const [formTask, setFormTask] = useState('');
  const [formOwner, setFormOwner] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formProject, setFormProject] = useState('');
  const [formStatus, setFormStatus] = useState<CommitmentStatus>('active');

  const loadCommitments = useCallback(async () => {
    if (!activeWorkspace) return;
    const rows = await api.listCommitments(activeWorkspace.id);
    setCommitments(rows);
  }, [activeWorkspace]);

  useEffect(() => {
    loadCommitments();
  }, [loadCommitments]);

  const owners = useMemo(() => Array.from(new Set(commitments.map((c) => c.owner))).sort(), [commitments]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const rows = commitments.filter((c) => {
      const matchesQ =
        !q ||
        c.task.toLowerCase().includes(q) ||
        c.commitment_code.toLowerCase().includes(q) ||
        c.owner.toLowerCase().includes(q) ||
        (c.supporting_quote || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesOwner = ownerFilter === 'all' || c.owner === ownerFilter;
      const matchesProj = projectFilter === 'all' || c.project_id === projectFilter;
      const matchesLang = languageFilter === 'all' || c.original_language === languageFilter;
      const matchesConf = c.confidence * 100 >= minConfidence;
      return matchesQ && matchesStatus && matchesOwner && matchesProj && matchesLang && matchesConf;
    });

    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === 'confidence') return factor * (a.confidence - b.confidence);
      if (sortKey === 'updated_at') return factor * (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());
      return factor * collator.compare(String(a[sortKey] || ''), String(b[sortKey] || ''));
    });
  }, [commitments, search, statusFilter, ownerFilter, projectFilter, languageFilter, minConfidence, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setSortDir('ascending');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkArchive = async () => {
    for (const id of selectedIds) {
      await api.updateCommitment(id, { is_archived: true, status: 'archived', explanation: 'Bulk archived from ledger' });
    }
    setSelectedIds(new Set());
    await loadCommitments();
    pushToast({ title: 'Archived selected commitments', variant: 'info' });
  };

  const handleExport = () => {
    const rows = (selectedIds.size ? filtered.filter((c) => selectedIds.has(c.id)) : filtered).map((c) => ({
      commitment_code: c.commitment_code,
      task: c.task,
      owner: c.owner,
      project: c.project_name || 'Unassigned',
      deadline: c.deadline,
      status: c.status,
      confidence: c.confidence,
      language: c.original_language,
      supporting_quote: c.supporting_quote || '',
      updated_at: c.updated_at,
    }));
    exportToCsv('promisetrace-commitments.csv', rows);
    pushToast({ title: 'CSV Exported', description: `${rows.length} commitments exported.`, variant: 'success' });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    await api.createCommitment({
      workspace_id: activeWorkspace.id,
      project_id: formProject || activeWorkspace.projects[0]?.id || null,
      task: formTask,
      owner: formOwner,
      deadline: formDeadline || 'Unspecified',
      status: formStatus,
    });
    setCreateOpen(false);
    setFormTask('');
    setFormOwner('');
    setFormDeadline('');
    await loadCommitments();
    pushToast({ title: 'Commitment created', variant: 'success' });
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    await api.updateCommitment(editTarget.id, {
      task: formTask,
      owner: formOwner,
      deadline: formDeadline,
      status: formStatus,
      explanation: 'Edited in Commitment Ledger',
    });
    setEditTarget(null);
    await loadCommitments();
    pushToast({ title: 'Commitment updated', variant: 'success' });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteCommitment(deleteTarget.id);
    setDeleteTarget(null);
    await loadCommitments();
    pushToast({ title: 'Commitment deleted', variant: 'info' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Commitment Ledger</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Searchable, auditable commitment state table with full drift and evidence history.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedIds.size > 0 && (
            <Button variant="secondary" size="sm" onClick={handleBulkArchive}>
              <Archive className="h-3.5 w-3.5" /> Archive ({selectedIds.size})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormTask('');
              setFormOwner('');
              setFormDeadline('Friday');
              setFormStatus('active');
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New Commitment
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              aria-label="Search commitments"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search ID, task, owner, or quote..."
              className="w-full rounded-lg border border-[#292929] bg-[#111111] py-2 pl-9 pr-3 text-sm text-[#F5F5F5]"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="proposed">Proposed</option>
            <option value="modified">Modified</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="unresolved">Unresolved</option>
          </select>
          <select
            aria-label="Filter by owner"
            value={ownerFilter}
            onChange={(e) => { setOwnerFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="all">All Owners</option>
            {owners.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) => { setLanguageFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="all">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="hinglish">Hinglish</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-3">
            <label htmlFor="proj-filter">Project:</label>
            <select
              id="proj-filter"
              value={projectFilter}
              onChange={(e) => { setProjectFilter(e.target.value); setPage(1); }}
              className="rounded-md border border-[#292929] bg-[#111111] px-2 py-1 text-xs text-[#F5F5F5]"
            >
              <option value="all">All Projects</option>
              {(activeWorkspace?.projects || []).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="conf-range">Min Confidence: <strong className="font-mono text-[#FFD600]">{minConfidence}%</strong></label>
            <input
              id="conf-range"
              type="range"
              min={0}
              max={95}
              step={5}
              value={minConfidence}
              onChange={(e) => { setMinConfidence(Number(e.target.value)); setPage(1); }}
            />
          </div>
        </div>
      </Card>

      {/* Sortable Semantic Table */}
      <Card className="p-0 overflow-hidden">
        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="ledger-caption">
          <table className="w-full text-left text-sm border-collapse min-w-[960px]">
            <caption id="ledger-caption" className="visually-hidden">
              Workspace Commitment Ledger
            </caption>
            <thead className="border-b border-[#292929] bg-[#111111] text-xs uppercase text-[#A1A1AA]">
              <tr>
                <th scope="col" className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all visible commitments"
                    checked={paginated.length > 0 && paginated.every((c) => selectedIds.has(c.id))}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(new Set(paginated.map((c) => c.id)));
                      else setSelectedIds(new Set());
                    }}
                  />
                </th>
                {(
                  [
                    ['commitment_code', 'ID'],
                    ['task', 'Task'],
                    ['owner', 'Owner'],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <th key={key} scope="col" aria-sort={sortKey === key ? sortDir : undefined} className="p-0 font-medium">
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => toggleSort(key)}
                      className="flex w-full items-center gap-1.5 px-4 py-3 text-left uppercase hover:text-[#FFD600]"
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 font-medium">Project</th>
                <th scope="col" aria-sort={sortKey === 'deadline' ? sortDir : undefined} className="p-0 font-medium">
                  <button type="button" aria-description="Sortable" onClick={() => toggleSort('deadline')} className="flex w-full items-center gap-1.5 px-4 py-3 uppercase hover:text-[#FFD600]">
                    <span>Deadline</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" aria-sort={sortKey === 'status' ? sortDir : undefined} className="p-0 font-medium">
                  <button type="button" aria-description="Sortable" onClick={() => toggleSort('status')} className="flex w-full items-center gap-1.5 px-4 py-3 uppercase hover:text-[#FFD600]">
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" aria-sort={sortKey === 'confidence' ? sortDir : undefined} className="p-0 font-medium">
                  <button type="button" aria-description="Sortable" onClick={() => toggleSort('confidence')} className="flex w-full items-center gap-1.5 px-4 py-3 uppercase hover:text-[#FFD600]">
                    <span>Confidence</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-4 py-3 font-medium">Last Updated</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-[#A1A1AA]">
                    No commitments match your filters.
                  </td>
                </tr>
              ) : (
                paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-[#1B1B1B]/60 transition-colors">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${c.commitment_code}`}
                        checked={selectedIds.has(c.id)}
                        onChange={() => toggleSelect(c.id)}
                      />
                    </td>
                    <th scope="row" className="px-4 py-3.5 font-mono text-xs font-semibold text-[#FFD600]">
                      <Link to={`/commitments/${c.id}`} className="hover:underline">
                        {c.commitment_code}
                      </Link>
                    </th>
                    <td className="px-4 py-3.5 max-w-[260px]">
                      <Link to={`/commitments/${c.id}`} className="font-medium text-[#F5F5F5] hover:text-[#FFD600] line-clamp-1">
                        {c.task}
                      </Link>
                      {c.supporting_quote && (
                        <p className="mt-0.5 text-xs text-[#71717A] truncate">"{c.supporting_quote}"</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">{c.owner}</td>
                    <td className="px-4 py-3.5 text-xs text-[#A1A1AA]">{c.project_name || 'Unassigned'}</td>
                    <td className="px-4 py-3.5 font-mono text-xs">{c.deadline}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3.5"><ConfidenceBadge confidence={c.confidence} label="Conf" /></td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#71717A]">{formatTimestamp(c.updated_at)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link to={`/commitments/${c.id}`}>
                          <Button size="sm" variant="ghost" aria-label={`View history for ${c.commitment_code}`}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit ${c.commitment_code}`}
                          onClick={() => {
                            setEditTarget(c);
                            setFormTask(c.task);
                            setFormOwner(c.owner);
                            setFormDeadline(c.deadline);
                            setFormStatus(c.status);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${c.commitment_code}`}
                          onClick={() => setDeleteTarget(c)}
                          className="text-[#EF4444] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#292929] px-4 py-3 text-xs text-[#A1A1AA]">
          <span>
            Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="font-mono">Page {page} / {totalPages}</span>
            <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>

      {/* Create Commitment Modal */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Commitment">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="new-cm-task" className="block text-xs font-medium text-[#A1A1AA] mb-1">Task Description</label>
            <input id="new-cm-task" required autoFocus value={formTask} onChange={(e) => setFormTask(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-cm-owner" className="block text-xs font-medium text-[#A1A1AA] mb-1">Owner</label>
              <input id="new-cm-owner" required value={formOwner} onChange={(e) => setFormOwner(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
            <div>
              <label htmlFor="new-cm-deadline" className="block text-xs font-medium text-[#A1A1AA] mb-1">Deadline</label>
              <input id="new-cm-deadline" value={formDeadline} onChange={(e) => setFormDeadline(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
          </div>
          <div>
            <label htmlFor="new-cm-proj" className="block text-xs font-medium text-[#A1A1AA] mb-1">Project</label>
            <select id="new-cm-proj" value={formProject} onChange={(e) => setFormProject(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
              {(activeWorkspace?.projects || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Commitment</Button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Modal */}
      <ModalDialog open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title={`Edit ${editTarget?.commitment_code || ''}`}>
        <form onSubmit={handleEditSave} className="space-y-4">
          <div>
            <label htmlFor="ed-cm-task" className="block text-xs font-medium text-[#A1A1AA] mb-1">Task</label>
            <input id="ed-cm-task" required autoFocus value={formTask} onChange={(e) => setFormTask(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-cm-owner" className="block text-xs font-medium text-[#A1A1AA] mb-1">Owner</label>
              <input id="ed-cm-owner" required value={formOwner} onChange={(e) => setFormOwner(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
            <div>
              <label htmlFor="ed-cm-deadline" className="block text-xs font-medium text-[#A1A1AA] mb-1">Deadline</label>
              <input id="ed-cm-deadline" value={formDeadline} onChange={(e) => setFormDeadline(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
          </div>
          <div>
            <label htmlFor="ed-cm-status" className="block text-xs font-medium text-[#A1A1AA] mb-1">Status</label>
            <select id="ed-cm-status" value={formStatus} onChange={(e) => setFormStatus(e.target.value as CommitmentStatus)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
              <option value="active">Active</option>
              <option value="proposed">Proposed</option>
              <option value="modified">Modified</option>
              <option value="completed">Completed</option>
              <option value="unconfirmed_completion">Unconfirmed Completion</option>
              <option value="cancelled">Cancelled</option>
              <option value="unresolved">Unresolved</option>
              <option value="expired">Expired Deadline</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Changes</Button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Commitment?"
        description={`Delete ${deleteTarget?.commitment_code} ("${deleteTarget?.task}")? All history events for this commitment will be removed.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" autoFocus onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete</Button>
        </div>
      </ModalDialog>
    </div>
  );
}
