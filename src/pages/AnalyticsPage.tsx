import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { AnalyticsSummary, Commitment } from '@/types';
import { Card } from '@/components/ui/Card';

const COLORS = ['#FFD600', '#22C55E', '#F59E0B', '#EF4444', '#38BDF8', '#A855F7'];

export function AnalyticsPage() {
  const { activeWorkspace } = useWorkspace();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [commitments, setCommitments] = useState<Commitment[]>([]);

  useEffect(() => {
    if (!activeWorkspace) return;
    Promise.all([
      api.getAnalytics(activeWorkspace.id),
      api.listCommitments(activeWorkspace.id),
    ]).then(([s, c]) => {
      setSummary(s);
      setCommitments(c);
    });
  }, [activeWorkspace]);

  const ownerDistribution = Object.entries(
    commitments.reduce<Record<string, number>>((acc, c) => {
      acc[c.owner] = (acc[c.owner] || 0) + 1;
      return acc;
    }, {}),
  ).map(([name, count]) => ({ name, count }));

  const driftTrend = (summary?.recent_activity || [])
    .slice()
    .reverse()
    .map((ev, idx) => ({
      step: `#${idx + 1}`,
      confidence: Math.round((ev.confidence ?? 0.8) * 100),
      driftEvents: ev.event_type.includes('modified') || ev.event_type.includes('reassigned') || ev.event_type.includes('split') ? 1 : 0,
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">NLP Analytics & Insights</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Speech-act patterns, multilingual breakdown, owner load, and commitment drift telemetry.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold">Speech-Act Classification Breakdown</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.speech_act_distribution || []}>
                <CartesianGrid stroke="#222222" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#A1A1AA" fontSize={10} interval={0} angle={-15} textAnchor="end" height={60} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10 }} />
                <Bar dataKey="value" fill="#FFD600" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold">Commitments by Owner</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={ownerDistribution} dataKey="count" nameKey="name" innerRadius={56} outerRadius={92} paddingAngle={4}>
                  {ownerDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold">Confidence & Drift Sequence</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={driftTrend}>
                <CartesianGrid stroke="#222222" strokeDasharray="3 3" />
                <XAxis dataKey="step" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10 }} />
                <Line type="monotone" dataKey="confidence" stroke="#FFD600" strokeWidth={2.5} dot={{ r: 4, fill: '#FFD600' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold">Language Distribution (EN / HI / Hinglish / Mixed)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.language_distribution || []}>
                <CartesianGrid stroke="#222222" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10 }} />
                <Bar dataKey="value" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
