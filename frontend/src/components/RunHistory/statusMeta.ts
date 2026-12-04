import { CheckCircle2, Sparkles, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { RunStatus } from '../../lib/types';

// Shared between the history table and the detail sheet, so a status always reads the same way.
export const STATUS_META: Record<RunStatus, { label: string; tone: 'good' | 'brand' | 'warn'; icon: LucideIcon }> = {
  completed: { label: 'Completed', tone: 'good', icon: CheckCircle2 },
  cleaned: { label: 'Pending review', tone: 'brand', icon: Sparkles },
  exception: { label: 'Exception', tone: 'warn', icon: TriangleAlert },
};
