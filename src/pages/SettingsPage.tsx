import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, ExternalLink, MessageSquarePlus, Save, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { api } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getConfiguredGithubRepo } from '@/components/ui/FeedbackModal';
import type { FeedbackItem, LanguageCode } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import { downloadFile, formatTimestamp } from '@/lib/utils';

export function SettingsPage() {
  const { user, updateProfile, deleteAccount } = useAuth();
  const { activeWorkspace, backendMode, pushToast } = useWorkspace();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [roleTitle, setRoleTitle] = useState(user?.role_title || '');
  const [prefLang, setPrefLang] = useState<LanguageCode>(user?.preferred_language || 'auto');

  const [notifDrift, setNotifDrift] = useState(user?.notification_preferences.deadline_drift ?? true);
  const [notifReview, setNotifReview] = useState(user?.notification_preferences.human_review ?? true);
  const [notifCancel, setNotifCancel] = useState(user?.notification_preferences.cancellations ?? true);

  const [preserveOriginal, setPreserveOriginal] = useState(user?.privacy_settings.preserve_original_text ?? true);
  const [maskPii, setMaskPii] = useState(user?.privacy_settings.mask_pii_exports ?? false);
  const [threshold, setThreshold] = useState(user?.model_preferences.confidence_threshold ?? 0.72);
  const [modelId, setModelId] = useState(user?.model_preferences.model_id || 'proposed');
  const [githubRepo, setGithubRepo] = useState(() => getConfiguredGithubRepo());
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    api.listFeedback(activeWorkspace?.id).then(setFeedbackList).catch(() => {});
  }, [activeWorkspace]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (githubRepo.trim()) {
      localStorage.setItem('promisetrace_github_repo', githubRepo.trim().replace(/\/+$/, ''));
    } else {
      localStorage.removeItem('promisetrace_github_repo');
    }
    await updateProfile({
      full_name: fullName,
      role_title: roleTitle,
      preferred_language: prefLang,
      notification_preferences: {
        new_commitments: true,
        deadline_drift: notifDrift,
        human_review: notifReview,
        cancellations: notifCancel,
      },
      privacy_settings: {
        preserve_original_text: preserveOriginal,
        mask_pii_exports: maskPii,
        retention_days: 365,
      },
      model_preferences: {
        model_id: modelId,
        confidence_threshold: threshold,
        auto_queue_ambiguous: true,
      },
    });
    pushToast({ title: 'Settings saved', description: 'Profile, model, and privacy settings updated.', variant: 'success' });
  };

  const handleExportAll = async () => {
    if (!activeWorkspace) return;
    const [conversations, commitments, reviews, experiments] = await Promise.all([
      api.listConversations(activeWorkspace.id),
      api.listCommitments(activeWorkspace.id, { include_archived: true }),
      api.listReviews(activeWorkspace.id),
      api.listExperiments(activeWorkspace.id),
    ]);
    downloadFile(
      `promisetrace-${activeWorkspace.slug}-export.json`,
      JSON.stringify({ workspace: activeWorkspace, conversations, commitments, reviews, experiments }, null, 2),
      'application/json',
    );
    pushToast({ title: 'Workspace data exported', variant: 'success' });
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    setDeleteModalOpen(false);
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Configuration</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Manage your profile, workspace, notifications, multilingual preferences, NLP model thresholds, and data exports.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* User Profile */}
        <Card className="space-y-4">
          <h2 className="text-base font-semibold">User Profile & Language</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="st-name" className="block text-xs text-[#A1A1AA] mb-1">Full Name</label>
              <input id="st-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
            <div>
              <label htmlFor="st-role" className="block text-xs text-[#A1A1AA] mb-1">Role Title</label>
              <input id="st-role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
            </div>
            <div>
              <label htmlFor="st-lang" className="block text-xs text-[#A1A1AA] mb-1">Default Analysis Language</label>
              <select id="st-lang" value={prefLang} onChange={(e) => setPrefLang(e.target.value as LanguageCode)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
                <option value="auto">Auto (EN / HI / Hinglish)</option>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Notifications & Privacy */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="text-base font-semibold">Notification Preferences</h2>
            {[
              ['Deadline drift alerts', notifDrift, setNotifDrift],
              ['Ambiguous prediction review alerts', notifReview, setNotifReview],
              ['Explicit cancellation alerts', notifCancel, setNotifCancel],
            ].map(([label, val, setter]) => (
              <label key={String(label)} className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#111111] px-3 py-2.5 text-sm">
                <span>{String(label)}</span>
                <input type="checkbox" checked={Boolean(val)} onChange={(e) => (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)} />
              </label>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold">Data Privacy</h2>
            <label className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#111111] px-3 py-2.5 text-sm">
              <span>Preserve original verbatim messages</span>
              <input type="checkbox" checked={preserveOriginal} onChange={(e) => setPreserveOriginal(e.target.checked)} />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#111111] px-3 py-2.5 text-sm">
              <span>Mask emails in CSV/JSON exports</span>
              <input type="checkbox" checked={maskPii} onChange={(e) => setMaskPii(e.target.checked)} />
            </label>
          </Card>
        </div>

        {/* Model & API Configuration */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Model & API Configuration</h2>
            <span className="font-mono text-xs text-[#FFD600]">
              Backend: {backendMode === 'fastapi' ? 'Connected (FastAPI)' : 'Offline Demo Mode'}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-model" className="block text-xs text-[#A1A1AA] mb-1">Default NLP Pipeline</label>
              <select id="st-model" value={modelId} onChange={(e) => setModelId(e.target.value)} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
                <option value="proposed">Proposed (Speech-Act + Matching + State Tracker)</option>
                <option value="baseline_b">Baseline B (Normalized Cosine Matching)</option>
                <option value="baseline_a">Baseline A (TF-IDF + Logistic Regression)</option>
              </select>
            </div>
            <div>
              <label htmlFor="st-thresh" className="block text-xs text-[#A1A1AA] mb-1">
                Review Queue Threshold: <strong className="font-mono text-[#FFD600]">{Math.round(threshold * 100)}%</strong>
              </label>
              <input id="st-thresh" type="range" min={0.5} max={0.9} step={0.02} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full mt-2" />
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs text-[#A1A1AA]">
            <Shield className="h-4 w-4 text-[#22C55E] shrink-0" />
            <span>Secret API keys are never stored or exposed in frontend bundles. Configure service credentials on the backend server environment only.</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-[#292929]">
            <div>
              <label htmlFor="st-github" className="block text-xs text-[#A1A1AA] mb-1">
                GitHub Repository URL (for Feedback & Issues)
              </label>
              <input
                id="st-github"
                type="url"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                placeholder="https://github.com/username/promisetrace-ai"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
            <div className="rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs flex flex-col justify-center">
              <span className="text-[#A1A1AA]">Supabase Auth & PostgreSQL Status</span>
              <span className={`mt-1 font-mono font-semibold ${isSupabaseConfigured ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}>
                {isSupabaseConfigured ? 'Connected (Supabase URL & Anon Key Active)' : 'Local SQLite Mode (Set VITE_SUPABASE_URL to connect)'}
              </span>
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" /> Save Settings
          </Button>
        </div>
      </form>

      {/* Submitted Feedback History */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
            <h2 className="text-base font-semibold">Recent Feedback Log ({feedbackList.length})</h2>
          </div>
          <span className="font-mono text-xs text-[#A1A1AA]">
            Synced to {isSupabaseConfigured ? 'Supabase' : 'SQLite / Local Store'}
          </span>
        </div>
        {feedbackList.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-2">
            No feedback submitted yet. Use the Feedback button in the top bar anytime.
          </p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {feedbackList.map((fb) => (
              <div key={fb.id} className="rounded-xl border border-[#292929] bg-[#111111] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F5F5F5]">{fb.title}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#FFD600]/15 px-2 py-0.5 font-mono text-[10px] text-[#FFD600]">
                      {fb.category}
                    </span>
                    <span className="font-mono text-[10px] text-[#71717A]">{formatTimestamp(fb.created_at)}</span>
                  </div>
                </div>
                <p className="mt-1 text-[#A1A1AA]">{fb.description}</p>
                {fb.github_issue_url && (
                  <a
                    href={fb.github_issue_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-[#FFD600] hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" /> Open GitHub Issue
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Data Export & Account Danger Zone */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-[#EF4444]/30">
        <div>
          <h2 className="text-base font-semibold">Export Data & Account</h2>
          <p className="text-xs text-[#A1A1AA]">Download all workspace records as JSON or permanently delete your local account.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportAll}>
            <Download className="h-3.5 w-3.5" /> Export Workspace JSON
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteModalOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete Account
          </Button>
        </div>
      </Card>

      <ModalDialog
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Account?"
        description="This removes your user session and account profile from this browser."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" autoFocus onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteAccount}>Delete Account</Button>
        </div>
      </ModalDialog>
    </div>
  );
}
