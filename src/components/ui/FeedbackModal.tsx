import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Copy, ExternalLink, MessageSquarePlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { api } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { FeedbackItem } from '@/types';
import { ModalDialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function getConfiguredGithubRepo(): string {
  return (
    localStorage.getItem('promisetrace_github_repo') ||
    (import.meta.env.VITE_GITHUB_REPO_URL as string | undefined) ||
    'https://github.com/Md-Moinuddin01/my-product-portfolio'
  ).replace(/\/+$/, '');
}

export function FeedbackModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { activeWorkspace, backendMode, pushToast } = useWorkspace();
  const location = useLocation();

  const [category, setCategory] = useState<FeedbackItem['category']>('general');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const repoUrl = getConfiguredGithubRepo();

  const buildGithubIssueUrl = () => {
    if (!repoUrl) return '';
    const labelsMap: Record<FeedbackItem['category'], string> = {
      bug: 'bug',
      feature: 'enhancement',
      nlp_accuracy: 'nlp-accuracy',
      ui_ux: 'ui-ux',
      general: 'feedback',
    };
    const body = [
      `### Category: \`${category}\``,
      `- **Route**: \`${location.pathname}\``,
      `- **Workspace**: \`${activeWorkspace?.name || 'Demo'}\``,
      `- **Backend Mode**: \`${backendMode}\``,
      `- **Supabase Connected**: \`${isSupabaseConfigured ? 'yes' : 'no (local SQLite/demo)'}\``,
      '',
      '### Description',
      description.trim(),
    ].join('\n');
    return `${repoUrl}/issues/new?title=${encodeURIComponent(title.trim() || '[Feedback] PromiseTrace AI')}&labels=${encodeURIComponent(labelsMap[category])}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const issueUrl = buildGithubIssueUrl();
      const saved = await api.submitFeedback({
        workspace_id: activeWorkspace?.id || null,
        author_name: user?.full_name || 'Guest User',
        author_email: user?.email,
        category,
        title: title.trim(),
        description: description.trim(),
        route_path: location.pathname,
        github_issue_url: issueUrl || undefined,
      });
      window.dispatchEvent(new CustomEvent('promisetrace:feedback-added', { detail: saved }));
      pushToast({
        title: 'Feedback submitted',
        description: isSupabaseConfigured
          ? 'Saved to Supabase & local feedback log.'
          : 'Saved to local backend feedback log.',
        variant: 'success',
      });
      setTitle('');
      setDescription('');
      onClose();
    } catch (err: any) {
      pushToast({
        title: 'Feedback error',
        description: err?.message || 'Could not submit feedback.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = `## [${category.toUpperCase()}] ${title || 'PromiseTrace AI Feedback'}\n- Route: \`${location.pathname}\`\n- Backend: \`${backendMode}\`\n\n${description}`;
    try {
      await navigator.clipboard.writeText(md);
      pushToast({ title: 'Copied Markdown', description: 'Ready to paste into GitHub Issues.', variant: 'info' });
    } catch {
      pushToast({ title: 'Clipboard unavailable', variant: 'warning' });
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Submit Feedback or Bug Report"
      description="Persists to Supabase / SQLite and prepares a structured GitHub Issue payload."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="fb-category" className="block text-xs font-medium text-[#A1A1AA] mb-1">
            Category
          </label>
          <select
            id="fb-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as FeedbackItem['category'])}
            className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          >
            <option value="general">General Feedback</option>
            <option value="nlp_accuracy">NLP / Hinglish Extraction Accuracy</option>
            <option value="bug">Bug / Execution Issue</option>
            <option value="feature">Feature Request</option>
            <option value="ui_ux">UI / UX Improvement</option>
          </select>
        </div>

        <div>
          <label htmlFor="fb-title" className="block text-xs font-medium text-[#A1A1AA] mb-1">
            Summary
          </label>
          <input
            id="fb-title"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Hinglish 'parso sham tak' deadline parsing"
            className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
          />
        </div>

        <div>
          <label htmlFor="fb-desc" className="block text-xs font-medium text-[#A1A1AA] mb-1">
            Details
          </label>
          <textarea
            id="fb-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, expected commitment output, or suggestion..."
            className="w-full rounded-lg border border-[#292929] bg-[#111111] p-3 text-sm text-[#F5F5F5]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#292929]">
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleCopyMarkdown}>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy MD
            </Button>
            {repoUrl && (
              <a
                href={buildGithubIssueUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#292929] bg-[#171717] px-2.5 py-1.5 text-xs text-[#FFD600] hover:border-[#FFD600]/40"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open GitHub Issue
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Feedback
            </Button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
