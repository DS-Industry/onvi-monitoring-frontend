const percentFormat = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 1,
});

/** A plan percent is null when there is no plan to compare with. */
export function formatPlanPercent(percent: number | null | undefined): string {
  return percent == null ? '—' : `${percentFormat.format(percent)}%`;
}
