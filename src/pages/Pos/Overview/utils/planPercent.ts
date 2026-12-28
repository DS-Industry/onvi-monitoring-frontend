import { formatNumber } from '@/utils/tableUnits';

/** A plan percent is null when there is no plan to compare with. */
export function formatPlanPercent(percent: number | null | undefined): string {
  return percent == null ? '—' : `${formatNumber(percent, 'double')}%`;
}
