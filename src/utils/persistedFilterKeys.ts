/**
 * Geography filters that are remembered in this browser (localStorage) and
 * shared between every page that uses the same URL key. Single and multi
 * selects are separate keys on purpose: `city` is not `cityIds`.
 *
 * Kept apart from `filterStorage` so `searchParamsUtils` can use it without
 * an import cycle.
 */
export const PERSISTED_FILTER_KEYS = [
  'countryId',
  'city',
  'cityIds',
  'posId',
  'posIds',
  'organizationId',
] as const;

export type PersistedFilterKey = (typeof PERSISTED_FILTER_KEYS)[number];
