const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export const formatNumber = (value: number | null | undefined): string =>
  value === null || value === undefined ? '—' : numberFormat.format(value);

export const formatRub = (value: number | null | undefined): string =>
  value === null || value === undefined ? '—' : `${numberFormat.format(value)} ₽`;

export const formatPercent = (value: number | null | undefined): string =>
  value === null || value === undefined ? '—' : `${numberFormat.format(value)}%`;

const ratioFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

/** Revenue per 1 ₽ of cost; keeps two decimals so small ratios stay visible. */
export const formatRubRatio = (value: number | null | undefined): string =>
  value === null || value === undefined ? '—' : `${ratioFormat.format(value)} ₽`;
