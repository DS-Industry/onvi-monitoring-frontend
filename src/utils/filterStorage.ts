import {
  formatIdsParam,
  updateSearchParams,
} from '@/utils/searchParamsUtils';
import {
  PERSISTED_FILTER_KEYS,
  type PersistedFilterKey,
} from '@/utils/persistedFilterKeys';

export {
  PERSISTED_FILTER_KEYS,
  type PersistedFilterKey,
} from '@/utils/persistedFilterKeys';

/** For pages that have only the single-POS select. */
export const POS_FILTER_KEYS: readonly PersistedFilterKey[] = ['posId'];

export const FILTER_STORAGE_PREFIX = 'onvi:filter:';

const MULTI_KEYS: ReadonlySet<PersistedFilterKey> = new Set([
  'cityIds',
  'posIds',
]);

/** Child filter is only meaningful inside its parent (pos in city, ...). */
const PARENT_KEY: Partial<Record<PersistedFilterKey, PersistedFilterKey>> = {
  cityIds: 'countryId',
  posId: 'city',
  posIds: 'cityIds',
};

const POSITIVE_INT = /^[1-9]\d*$/;

export const isPersistedFilterKey = (key: string): key is PersistedFilterKey =>
  (PERSISTED_FILTER_KEYS as readonly string[]).includes(key);

/**
 * Canonical string for a filter value, or undefined when the value is empty
 * or not a real id (e.g. the legacy "*" = "all" marker).
 */
export const normalizeFilterValue = (
  key: PersistedFilterKey,
  raw: unknown
): string | undefined => {
  if (raw === undefined || raw === null) return undefined;

  const parts = Array.isArray(raw)
    ? raw.map(item => String(item).trim())
    : String(raw)
        .split(MULTI_KEYS.has(key) ? ',' : '\u0000')
        .map(item => item.trim());

  if (!parts.length || parts.some(part => !POSITIVE_INT.test(part))) {
    return undefined;
  }

  if (MULTI_KEYS.has(key)) {
    return formatIdsParam(parts.map(Number));
  }

  return parts.length === 1 ? parts[0] : undefined;
};

const storageKeyOf = (key: PersistedFilterKey) =>
  `${FILTER_STORAGE_PREFIX}${key}`;

const hasStorage = () => typeof localStorage !== 'undefined';

export const readSavedFilter = (
  key: PersistedFilterKey
): string | undefined => {
  if (!hasStorage()) return undefined;

  try {
    const raw = localStorage.getItem(storageKeyOf(key));
    if (raw === null) return undefined;

    const normalized = normalizeFilterValue(key, raw);
    if (normalized === undefined) {
      localStorage.removeItem(storageKeyOf(key));
    }
    return normalized;
  } catch {
    return undefined;
  }
};

export const writeSavedFilter = (
  key: PersistedFilterKey,
  value: unknown
): void => {
  if (!hasStorage()) return;

  try {
    const normalized = normalizeFilterValue(key, value);
    if (normalized === undefined) {
      localStorage.removeItem(storageKeyOf(key));
    } else {
      localStorage.setItem(storageKeyOf(key), normalized);
    }
  } catch {
    // storage may be full or blocked; filters just won't be remembered
  }
};

export const clearSavedFilters = (keys: readonly PersistedFilterKey[]): void => {
  if (!hasStorage()) return;

  try {
    keys.forEach(key => localStorage.removeItem(storageKeyOf(key)));
  } catch {
    // ignore
  }
};

/** Remember the persisted keys found in a URL update (undefined = forget). */
export const persistFilterUpdates = (updates: Record<string, unknown>): void => {
  Object.entries(updates).forEach(([key, value]) => {
    if (isPersistedFilterKey(key)) {
      writeSavedFilter(key, value);
    }
  });
};

/**
 * Same as `updateSearchParams`, but also remembers geography filters.
 * Use only from handlers of a filter control the user operates; programmatic
 * defaults must keep using the plain `updateSearchParams`.
 */
export const updateSearchParamsPersisted = (
  searchParams: URLSearchParams,
  setSearchParams: (params: URLSearchParams) => void,
  updates: Record<string, unknown>
) => {
  updateSearchParams(searchParams, setSearchParams, updates);
  persistFilterUpdates(updates);
};

/**
 * Value that `useRestoreFilters` is about to put into the URL on mount.
 * Lets "city changed -> clear pos" effects start from the restored city so
 * they do not treat the restore itself as a user change.
 */
export const peekRestoredFilter = (
  key: PersistedFilterKey,
  keys: readonly PersistedFilterKey[],
  searchParams: URLSearchParams
): string | undefined => planFilterRestore(keys, searchParams)[key];

const hasUrlValue = (searchParams: URLSearchParams, key: string) =>
  Boolean(searchParams.get(key));

/**
 * Which saved filters to put into the URL. The URL always wins, and a saved
 * child (pos) is skipped when the URL points to a different parent (city).
 */
export const planFilterRestore = (
  keys: readonly PersistedFilterKey[],
  searchParams: URLSearchParams,
  read: (key: PersistedFilterKey) => string | undefined = readSavedFilter
): Partial<Record<PersistedFilterKey, string>> => {
  const plan: Partial<Record<PersistedFilterKey, string>> = {};

  keys.forEach(key => {
    if (hasUrlValue(searchParams, key)) return;

    const saved = read(key);
    if (!saved) return;

    const parent = PARENT_KEY[key];
    if (parent && hasUrlValue(searchParams, parent)) {
      const urlParent = normalizeFilterValue(parent, searchParams.get(parent));
      if (!urlParent || urlParent !== read(parent)) return;
    }

    plan[key] = saved;
  });

  return plan;
};
