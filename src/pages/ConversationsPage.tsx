import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Download,
  FileUp,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { Conversation } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import { downloadFile, formatTimestamp, parseConversationInput } from '@/lib/utils';

export function ConversationsPage() {
  const { activeWorkspace, pushToast } = useWorkspace();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [rawMessages, setRawMessages] = useState(
    'Arjun: Priya, homepage Friday tak ready ho jayega?\nPriya: Frontend mera hai, Friday tak ready kar dunga.\nPriya: Actually Thursday ko basic version bhejunga.',
  );
  const [sourceType, setSourceType] = useState<'manual' | 'csv' | 'json' | 'txt'>('manual');
  const [submitting, setSubmitting] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!activeWorkspace) return;
    const list = await api.listConversations(activeWorkspace.id);
    setConversations(list);
  }, [activeWorkspace]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const filtered = useMemo(() => {
    return conversations.filter((c) => {
      const q = search.toLowerCase();
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.participants.some((p) => p.toLowerCase().includes(q));
      const matchesLang = langFilter === 'all' || c.original_language === langFilter;
      const matchesStatus = statusFilter === 'all' || c.analysis_status === statusFilter;
      return matchesQuery && matchesLang && matchesStatus;
    });
  }, [conversations, search, langFilter, statusFilter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'json', 'txt'].includes(ext || '')) {
      pushToast({ title: 'Unsupported file', description: 'Please upload CSV, JSON, or TXT files.', variant: 'error' });
      return;
    }
    setSourceType(ext as 'csv' | 'json' | 'txt');
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      setRawMessages(String(reader.result || ''));
      pushToast({ title: 'File loaded', description: `${file.name} ready for analysis.`, variant: 'info' });
    };
    reader.readAsText(file);
  };

  const handleCreateAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    const parsed = parseConversationInput(rawMessages, sourceType === 'manual' ? 'auto' : sourceType);
    if (!parsed.length) {
      pushToast({ title: 'No valid messages', description: 'Enter at least one speaker/message line.', variant: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.analyzeConversation({
        workspace_id: activeWorkspace.id,
        project_id: projectId || activeWorkspace.projects[0]?.id || null,
        title: title.trim() || `Conversation (${parsed.length} msgs)`,
        source_type: sourceType,
        language_hint: 'auto',
        persist: true,
        messages: parsed,
      });
      setCreateOpen(false);
      setTitle('');
      await loadConversations();
      pushToast({
        title: 'Conversation analyzed',
        description: `Detected ${res.created_commitments.length} commitments and ${res.events.length} events.`,
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteConversation(deleteTarget.id);
    pushToast({ title: 'Conversation deleted', description: deleteTarget.title, variant: 'info' });
    setDeleteTarget(null);
    loadConversations();
  };

  const handleExportConversation = async (conv: Conversation) => {
    const detail = await api.getConversationAnalysis(conv.id);
    downloadFile(
      `${conv.id.slice(0, 8)}-processed.json`,
      JSON.stringify(detail, null, 2),
      'application/json',
    );
    pushToast({ title: 'Exported JSON', description: `${conv.title} exported with original + normalized text.`, variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conversation Management</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Import CSV, JSON, or TXT transcripts. Original message text is always preserved verbatim.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Import / Create Conversation
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              aria-label="Search conversations"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, ID, or participant..."
              className="w-full rounded-lg border border-[#292929] bg-[#111111] py-2 pl-9 pr-3 text-sm text-[#F5F5F5]"
            />
          </div>
          <select
            aria-label="Filter by language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="all">All Languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="hinglish">Hinglish</option>
            <option value="mixed">Mixed</option>
          </select>
          <select
            aria-label="Filter by analysis status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="all">All Statuses</option>
            <option value="analyzed">Analyzed</option>
            <option value="needs_review">Needs Review</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </Card>

      {/* Conversations Table */}
      <Card className="p-0 overflow-hidden">
        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="conv-table-caption">
          <table className="w-full text-left text-sm border-collapse min-w-[820px]">
            <caption id="conv-table-caption" className="visually-hidden">
              Workspace conversations and commitment counts
            </caption>
            <thead className="border-b border-[#292929] bg-[#111111] text-xs uppercase text-[#A1A1AA]">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Conversation</th>
                <th scope="col" className="px-4 py-3 font-medium">Project</th>
                <th scope="col" className="px-4 py-3 font-medium">Participants</th>
                <th scope="col" className="px-4 py-3 font-medium">Msgs</th>
                <th scope="col" className="px-4 py-3 font-medium">Language</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Commitments</th>
                <th scope="col" className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#A1A1AA]">
                    No conversations match your filters. Import a conversation to begin.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#1B1B1B]/60 transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F5F5F5]">{c.title}</p>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#71717A]">
                        <span>{c.id.slice(0, 12)}</span>
                        <span>· {formatTimestamp(c.created_at)}</span>
                        {c.is_synthetic && <span className="text-[#FFD600]">· Synthetic Sample</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#A1A1AA]">{c.project_name || 'Unassigned'}</td>
                    <td className="px-4 py-3.5 text-xs text-[#F5F5F5]">{c.participants.join(', ')}</td>
                    <td className="px-4 py-3.5 font-mono text-xs">{c.message_count}</td>
                    <td className="px-4 py-3.5 font-mono text-xs uppercase text-[#FFD600]">{c.original_language}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          c.analysis_status === 'needs_review'
                            ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
                            : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
                        }`}
                      >
                        {c.analysis_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold">{c.commitments_detected}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/analyze?conversation=${encodeURIComponent(c.id)}`)}
                        >
                          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                          Inspect
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Export ${c.title}`}
                          onClick={() => handleExportConversation(c)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${c.title}`}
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
      </Card>

      {/* Import / Create Modal */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Import or Create Conversation"
        description="Paste lines as 'Speaker: message', or upload CSV / JSON / TXT exports."
      >
        <form onSubmit={handleCreateAndAnalyze} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="conv-title" className="block text-xs font-medium text-[#A1A1AA] mb-1">Title</label>
              <input
                id="conv-title"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sprint Planning Sync"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label htmlFor="conv-project" className="block text-xs font-medium text-[#A1A1AA] mb-1">Project</label>
              <select
                id="conv-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              >
                <option value="">Default / Unassigned</option>
                {(activeWorkspace?.projects || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="conv-file" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Upload CSV / JSON / TXT (optional)
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#3A3A3A] bg-[#111111] px-3 py-2.5 text-xs text-[#A1A1AA] hover:border-[#FFD600]/50 hover:text-[#F5F5F5]">
              <FileUp className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              <span>Choose CSV, JSON, or TXT conversation export</span>
              <input id="conv-file" type="file" accept=".csv,.json,.txt" onChange={handleFileUpload} className="sr-only" />
            </label>
          </div>

          <div>
            <label htmlFor="conv-raw" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Messages (original text preserved verbatim)
            </label>
            <textarea
              id="conv-raw"
              rows={6}
              required
              value={rawMessages}
              onChange={(e) => setRawMessages(e.target.value)}
              className="w-full rounded-lg border border-[#292929] bg-[#111111] p-3 font-mono text-xs text-[#F5F5F5] resize-y"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={submitting}>Save & Analyze</Button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal (autofocus on Cancel safe action per Modern Web Guidance) */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Conversation?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" autoFocus onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete Conversation</Button>
        </div>
      </ModalDialog>
    </div>
  );
}
