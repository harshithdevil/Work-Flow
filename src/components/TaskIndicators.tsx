import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { ProjectColor, TaskStatus } from '../types/teamflow';
import type { DeadlineUrgency } from '../utils/taskMetrics';

export const STATUS_DISPLAY_LABELS: Record<TaskStatus, string> = {
  Pending: 'To do',
  'In Progress': 'Doing',
  Completed: 'Done',
};

export const PROJECT_ACCENT_STYLES: Record<
  ProjectColor,
  { bar: string; gradient: string; text: string }
> = {
  indigo: {
    bar: 'bg-[#FF5B1F]',
    gradient: 'from-[#FF5B1F] to-[#FF8A3D]',
    text: 'text-[#FF8A3D]',
  },
  cyan: {
    bar: 'bg-[#3B5BFF]',
    gradient: 'from-[#3B5BFF] to-[#6B85FF]',
    text: 'text-[#8AA0FF]',
  },
  emerald: {
    bar: 'bg-[#22C55E]',
    gradient: 'from-[#16A34A] to-[#22C55E]',
    text: 'text-[#22C55E]',
  },
  amber: {
    bar: 'bg-[#FFC53D]',
    gradient: 'from-[#E59E0B] to-[#FFC53D]',
    text: 'text-[#FFC53D]',
  },
  sky: {
    bar: 'bg-[#8B5CF6]',
    gradient: 'from-[#3B5BFF] to-[#8B5CF6]',
    text: 'text-[#A78BFA]',
  },
  violet: {
    bar: 'bg-[#FF8A3D]',
    gradient: 'from-[#FF5B1F] to-[#8B5CF6]',
    text: 'text-[#FF8A3D]',
  },
};

export function StatusChip({ status }: { status: TaskStatus }) {
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 py-1 text-xs font-semibold text-[#22C55E] whitespace-nowrap transition-colors">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{STATUS_DISPLAY_LABELS[status]}</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B5BFF]/45 bg-[#3B5BFF]/20 px-2.5 py-1 text-xs font-semibold text-[#8AA0FF] whitespace-nowrap transition-colors">
        <Clock className="h-3.5 w-3.5 shrink-0 text-[#3B5BFF]" aria-hidden="true" />
        <span>{STATUS_DISPLAY_LABELS[status]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFC53D]/40 bg-[#FFC53D]/15 px-2.5 py-1 text-xs font-semibold text-[#FFC53D] whitespace-nowrap transition-colors">
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{STATUS_DISPLAY_LABELS[status]}</span>
    </span>
  );
}

export function DeadlineIndicator({
  urgency,
  label,
}: {
  urgency: DeadlineUrgency;
  label: string;
}) {
  if (urgency === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5D7A] font-mono tabular-nums whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF3B5C]" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (urgency === 'due-today' || urgency === 'due-soon') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFC53D] font-mono tabular-nums whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (urgency === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[#22C55E] font-mono tabular-nums whitespace-nowrap">
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#9A9AAE] font-mono tabular-nums whitespace-nowrap">
      <span>{label}</span>
    </span>
  );
}
