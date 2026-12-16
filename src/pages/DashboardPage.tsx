import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  Inbox,
  ListChecks,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { AnalyticsSummary } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AnimatedCounter, Skeleton } from '@/components/ui/AnimatedCounter';
import { formatTimestamp } from '@/lib/utils';

const CHART_COLORS = ['#FFD600', '#22C55E', '#F59E0B', '#EF4444', '#38BDF8', '#A1A1AA'];

export function DashboardPage() {
  const { activeWorkspace, backendMode } = useWorkspace();
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('30d');

  useEffect(() => {
    if (!activeWorkspace) return;
    setLoading(true);
    api
      .getAnalytics(activeWorkspace.id)
      .then(setData)
      .finally(() => setLoading(false));
  }, [activeWorkspace, range]);

  const metrics = data?.metrics;

  const metricCards = [
    { label: 'Conversations Analyzed', value: metrics?.total_conversations ?? 0, icon: MessageSquareText, tone: 'text-[#F5F5F5]', link: '/conversations' },
    { label: 'Total Commitments', value: metrics?.total_commitments ?? 0, icon: ListChecks, tone: 'text-[#FFD600]', link: '/commitments' },
    { label: 'Active Commitments', value: metrics?.active_commitments ?? 0, icon: Sparkles, tone: 'text-[#FFD600]', link: '/commitments?status=active' },
    { label: 'Completed', value: metrics?.completed_commitments ?? 0, icon: CheckCircle2, tone: 'text-[#22C55E]', link: '/commitments?status=completed' },
    { label: 'Modified (Drift)', value: metrics?.modified_commitments ?? 0, icon: Edit3, tone: 'text-[#F59E0B]', link: '/commitments?status=modified' },
    { label: 'Pending Reviews', value: metrics?.pending_reviews ?? 0, icon: Inbox, tone: 'text-[#F59E0B]', link: '/review' },
    { label: 'Unresolved', value: metrics?.unresolved_commitments ?? 0, icon: AlertTriangle, tone: 'text-[#EF4444]', link: '/commitments?status=unresolved' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Commitment Intelligence Dashboard</h1>
            {activeWorkspace?.is_demo && (
              <span className="rounded-full border border-[#FFD600]/35 bg-[#FFD600]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#FFD600]">
                Synthetic Demo Workspace
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Real-time state tracking across {activeWorkspace?.name || 'workspace'} ({backendMode === 'fastapi' ? 'Live FastAPI DB' : 'Client Demo Store'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#292929] bg-[#111111] p-0.5">
            {(['7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  range === r ? 'bg-[#FFD600] text-[#080808]' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                {r === 'all' ? 'All time' : `Last ${r}`}
              </button>
            ))}
          </div>
          <Link to="/analyze">
            <Button size="sm" variant="primary">New Analysis</Button>
          </Link>
        </div>
      </div>

      {/* Top 7 Metrics */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {metricCards.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.label} to={m.link} className="block">
                <Card hover className="h-full p-4">
                  <div className="flex items-center justify-between">
                    <Icon className={`h-4 w-4 ${m.tone}`} aria-hidden="true" />
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-2xl font-bold tracking-tight">
                    <AnimatedCounter value={m.value} />
                  </p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">{m.label}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Interactive Visualizations */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold">Commitment Status Distribution</h2>
          <p className="text-xs text-[#A1A1AA]">Current lifecycle breakdown across active ledger</p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.status_distribution?.length ? data.status_distribution : [{ name: 'No data', value: 1 }]}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(data?.status_distribution || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10, color: '#F5F5F5' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(data?.status_distribution || []).map((s, idx) => (
              <span key={s.name} className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                {s.name}: <strong className="text-[#F5F5F5]">{s.value}</strong>
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">Speech-Act Classification</h2>
          <p className="text-xs text-[#A1A1AA]">Multilingual utterances classified by intent</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.speech_act_distribution || []} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid stroke="#222222" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <YAxis dataKey="name" type="category" stroke="#A1A1AA" fontSize={10} width={112} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10, color: '#F5F5F5' }}
                />
                <Bar dataKey="value" fill="#FFD600" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">Language & Review Health</h2>
          <p className="text-xs text-[#A1A1AA]">English, Hindi & Hinglish message mix</p>
          <div className="mt-4 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.language_distribution || []}>
                <CartesianGrid stroke="#222222" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10, color: '#F5F5F5' }}
                />
                <Bar dataKey="value" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#292929] pt-3 text-xs">
            <div className="rounded-lg border border-[#292929] bg-[#111111] p-2.5">
              <span className="text-[#A1A1AA]">Pending Review</span>
              <p className="mt-0.5 font-mono text-base font-bold text-[#F59E0B]">{metrics?.pending_reviews ?? 0}</p>
            </div>
            <div className="rounded-lg border border-[#292929] bg-[#111111] p-2.5">
              <span className="text-[#A1A1AA]">Resolved Reviews</span>
              <p className="mt-0.5 font-mono text-base font-bold text-[#22C55E]">{metrics?.resolved_reviews ?? 0}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Commitment & Drift Activity */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Recent Commitment & Drift Activity</h2>
            <p className="text-xs text-[#A1A1AA]">Click any event to inspect the commitment timeline and evidence.</p>
          </div>
          <Link to="/commitments">
            <Button variant="outline" size="sm">View Full Ledger</Button>
          </Link>
        </div>

        <div className="mt-4 divide-y divide-[#222222]">
          {!data?.recent_activity?.length ? (
            <p className="py-6 text-center text-sm text-[#A1A1AA]">
              No activity recorded yet. Analyze a conversation to detect commitments.
            </p>
          ) : (
            data.recent_activity.slice(0, 8).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => navigate(`/commitments/${ev.commitment_id}`)}
                className="flex w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:bg-[#1B1B1B] px-2 rounded-lg"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#FFD600]">
                      {ev.commitment_code || ev.commitment_id.slice(0, 8)}
                    </span>
                    <span className="rounded-md border border-[#292929] bg-[#111111] px-2 py-0.5 font-mono text-[11px] text-[#F5F5F5]">
                      {ev.event_type}
                    </span>
                    {ev.speaker && <span className="text-xs text-[#A1A1AA]">by {ev.speaker}</span>}
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#F5F5F5] truncate">{ev.task || ev.explanation}</p>
                  <p className="mt-0.5 text-xs text-[#A1A1AA] truncate">Evidence: "{ev.evidence_text}"</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[#71717A]">{formatTimestamp(ev.created_at)}</span>
              </button>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
