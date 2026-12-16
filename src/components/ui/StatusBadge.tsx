import React from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Edit3,
  HelpCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CommitmentStatus } from '@/types';

const STATUS_CONFIG: Record<
  CommitmentStatus | string,
  { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  active: {
    label: 'Active',
    classes: 'bg-[#FFD600]/12 text-[#FFD600] border-[#FFD600]/35',
    icon: Sparkles,
  },
  proposed: {
    label: 'Proposed',
    classes: 'bg-sky-500/12 text-sky-300 border-sky-500/35',
    icon: HelpCircle,
  },
  modified: {
    label: 'Modified',
    classes: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
    icon: Edit3,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35',
    icon: CheckCircle2,
  },
  unconfirmed_completion: {
    label: 'Unconfirmed Completion',
    classes: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
    icon: HelpCircle,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/35',
    icon: XCircle,
  },
  unresolved: {
    label: 'Unresolved',
    classes: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
    icon: AlertTriangle,
  },
  expired: {
    label: 'Expired Deadline',
    classes: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    icon: Clock,
  },
  archived: {
    label: 'Archived',
    classes: 'bg-zinc-500/15 text-zinc-400 border-zinc-600/35',
    icon: Archive,
  },
};

export function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    classes: 'bg-zinc-800 text-zinc-300 border-zinc-700',
    icon: HelpCircle,
  };
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        cfg.classes,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function ConfidenceBadge({ confidence, label = 'Confidence' }: { confidence: number; label?: string }) {
  const pct = Math.round(confidence * 100);
  const tier =
    confidence >= 0.8
      ? 'text-[#22C55E] border-[#22C55E]/30 bg-[#22C55E]/10'
      : confidence >= 0.65
      ? 'text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10'
      : 'text-[#EF4444] border-[#EF4444]/30 bg-[#EF4444]/10';

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs', tier)}>
      <span className="opacity-80">{label}:</span>
      <span className="font-semibold">{pct}%</span>
    </span>
  );
}
