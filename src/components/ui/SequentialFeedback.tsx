import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquarePlus,
  Pause,
  Play,
  Quote,
  Send,
} from 'lucide-react';
import { api } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useWorkspace } from '@/context/WorkspaceContext';
import { getConfiguredGithubRepo } from '@/components/ui/FeedbackModal';
import type { FeedbackItem } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatTimestamp } from '@/lib/utils';

const SEED_COMMENTS: FeedbackItem[] = [
  {
    id: 'seed-fb-1',
    author_name: 'Priya Nair',
    category: 'nlp_accuracy',
    title: 'Hinglish deadline shift tracking',
    description:
      'Caught "Actually Thursday ko basic version bhejunga" and updated the deadline timeline cleanly without losing the original Friday promise.',
    status: 'open',
    created_at: '2026-12-14T10:30:00Z',
  },
  {
    id: 'seed-fb-2',
    author_name: 'Rohan Kapoor',
    category: 'feature',
    title: 'Uncertain promises never auto-confirmed',
    description:
      '"Main shayad next week kar paunga" went straight to the Human Review inbox instead of creating a fake confirmed deadline.',
    status: 'open',
    created_at: '2026-12-15T09:15:00Z',
  },
  {
    id: 'seed-fb-3',
    author_name: 'Ananya Sharma',
    category: 'ui_ux',
    title: 'Clear evidence & audit trail',
    description:
      'Seeing the exact original message next to the normalized text and similarity score makes reviewing team commitments effortless.',
    status: 'open',
    created_at: '2026-12-16T11:45:00Z',
  },
];

export function SequentialFeedback({
  workspaceId,
  showForm = true,
  includeSeedFallback = true,
}: {
  workspaceId?: string;
  showForm?: boolean;
  includeSeedFallback?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const { pushToast } = useWorkspace();

  const [items, setItems] = useState<FeedbackItem[]>(includeSeedFallback ? SEED_COMMENTS : []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  // Compact inline form state
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [category, setCategory] = useState<FeedbackItem['category']>('general');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadComments = useCallback(async () => {
    try {
      const fetched = await api.listFeedback(workspaceId);
      const merged = [...fetched];
      if (includeSeedFallback) {
        SEED_COMMENTS.forEach((seed) => {
          if (!merged.some((m) => m.id === seed.id)) merged.push(seed);
        });
      }
      setItems(merged);
      setActiveIndex(0);
    } catch {
      if (includeSeedFallback) setItems(SEED_COMMENTS);
    }
  }, [workspaceId, includeSeedFallback]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    const onAdded = (e: Event) => {
      const detail = (e as CustomEvent<FeedbackItem>).detail;
      if (detail) {
        setItems((prev) => [detail, ...prev.filter((i) => i.id !== detail.id)]);
        setActiveIndex(0);
      } else {
        void loadComments();
      }
    };
    window.addEventListener('promisetrace:feedback-added', onAdded);
    return () => window.removeEventListener('promisetrace:feedback-added', onAdded);
  }, [loadComments]);

  // Sequential one-by-one auto-advance (never shows multiple comments at the same time)
  useEffect(() => {
    if (reducedMotion || paused || hovered || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [items.length, paused, hovered, reducedMotion]);

  const activeItem = items.length ? items[activeIndex % items.length] : null;
  const repoUrl = getConfiguredGithubRepo();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !description.trim()) {
      pushToast({ title: 'Missing fields', description: 'Please enter your name and comment.', variant: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      const summary = title.trim() || description.trim().slice(0, 48);
      const issueUrl = repoUrl
        ? `${repoUrl}/issues/new?title=${encodeURIComponent(summary)}&body=${encodeURIComponent(description.trim())}`
        : undefined;
      const saved = await api.submitFeedback({
        workspace_id: workspaceId || null,
        author_name: authorName.trim(),
        author_email: authorEmail.trim() || undefined,
        category,
        title: summary,
        description: description.trim(),
        route_path: window.location.pathname,
        github_issue_url: issueUrl,
      });
      setItems((prev) => [saved, ...prev.filter((i) => i.id !== saved.id)]);
      setActiveIndex(0);
      setAuthorName('');
      setAuthorEmail('');
      setTitle('');
      setDescription('');
      pushToast({
        title: 'Comment posted',
        description: isSupabaseConfigured
          ? 'Saved to Supabase and displayed in the sequential feed.'
          : 'Saved and displayed in the sequential feed.',
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={showForm ? 'grid gap-6 lg:grid-cols-12 items-stretch' : 'w-full'}>
      {/* Strictly Single Comment Card at a Time */}
      <Card
        className={showForm ? 'lg:col-span-7 flex flex-col justify-between' : 'flex flex-col justify-between'}
      >
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          className="flex flex-col justify-between h-full gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] pb-3">
            <div className="flex items-center gap-2">
              <Quote className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              <span className="font-mono text-xs uppercase tracking-wider text-[#FFD600]">
                Sequential Feedback Stream
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#A1A1AA]">
                {items.length ? `${(activeIndex % items.length) + 1} / ${items.length}` : '0 / 0'}
              </span>
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous comment"
                    onClick={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
                  >
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next comment"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
                  >
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={paused ? 'Resume auto-advance' : 'Pause auto-advance'}
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
                  >
                    {paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Single active comment container */}
          <div className="min-h-[145px] flex items-center">
            {!activeItem ? (
              <p className="w-full text-center text-sm text-[#A1A1AA]">
                No comments submitted yet. Post the first feedback item!
              </p>
            ) : (
              <AnimatePresence mode="wait">
                <motion.article
                  key={activeItem.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full rounded-xl border border-[#292929] bg-[#111111] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#FFD600]/12 px-2 py-0.5 font-mono text-[10px] uppercase text-[#FFD600]">
                      {activeItem.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {formatTimestamp(activeItem.created_at)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[#F5F5F5]">{activeItem.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                      "{activeItem.description}"
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#222222] pt-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD600] text-[10px] font-bold text-[#080808]">
                        {activeItem.author_name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="font-medium text-[#F5F5F5]">{activeItem.author_name}</span>
                    </div>
                    {activeItem.github_issue_url && (
                      <a
                        href={activeItem.github_issue_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#FFD600] hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        GitHub Issue
                      </a>
                    )}
                  </div>
                </motion.article>
              </AnimatePresence>
            )}
          </div>
        </div>
      </Card>

      {/* Compact Feedback Submission Form */}
      {showForm && (
        <Card className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#F5F5F5]">Leave Feedback</h3>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                aria-label="Your name"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F5]"
              />
              <input
                aria-label="Email (optional)"
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                aria-label="Feedback category"
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackItem['category'])}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F5]"
              >
                <option value="general">General</option>
                <option value="nlp_accuracy">NLP Accuracy</option>
                <option value="feature">Feature Idea</option>
                <option value="bug">Bug Report</option>
                <option value="ui_ux">UI / UX</option>
              </select>
              <input
                aria-label="Short summary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short summary"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F5]"
              />
            </div>

            <textarea
              aria-label="Your comment"
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a comment or NLP test note..."
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-xs text-[#F5F5F5] resize-y"
            />

            <Button type="submit" variant="primary" size="sm" className="w-full" loading={submitting}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Post Single Comment
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
