import type { TFunction } from 'i18next';

export type PaginationUnit =
  | 'objects'
  | 'devices'
  | 'collections'
  | 'operations'
  | 'reports'
  | 'promocodes'
  | 'positions'
  | 'leftovers';

export function formatPaginationTotal(
  t: TFunction,
  total: number,
  range: [number, number],
  unit: PaginationUnit
): string {
  return t('pagination.range', {
    from: range[0],
    to: range[1],
    total,
    unit: t(`pagination.units.${unit}`, { count: total }),
  });
}
