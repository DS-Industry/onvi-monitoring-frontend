import { PERSISTED_FILTER_KEYS } from '@/utils/persistedFilterKeys';

const serializeParamValue = (value: unknown): string | undefined => {
  if (Array.isArray(value)) {
    const ids = [...new Set(value.map(Number).filter(id => !Number.isNaN(id)))].sort(
      (a, b) => a - b
    );
    return ids.length ? ids.join(',') : undefined;
  }
  return String(value);
};

export const formatIdsParam = (ids: number[]): string | undefined => {
  const unique = [...new Set(ids.filter(id => !Number.isNaN(id)))].sort(
    (a, b) => a - b
  );
  return unique.length ? unique.join(',') : undefined;
};

export const parseIdsParam = (
  searchParams: URLSearchParams,
  key: string
): number[] => {
  const raw = searchParams.get(key);
  if (!raw) return [];

  return [
    ...new Set(
      raw
        .split(',')
        .map(id => Number(id.trim()))
        .filter(id => !Number.isNaN(id))
    ),
  ];
};

export const updateSearchParams = (
  searchParams: URLSearchParams,
  setSearchParams: (params: URLSearchParams) => void,
  updates: Record<string, unknown>
) => {
  const newParams = new URLSearchParams(searchParams);
  // `searchParams` can be a stale render snapshot (mount effects run after
  // saved filters were restored into the URL). Never let such a write wipe
  // restored geography filters; explicit `updates` below still win.
  if (typeof window !== 'undefined') {
    const live = new URLSearchParams(window.location.search);
    PERSISTED_FILTER_KEYS.forEach(key => {
      const value = live.get(key);
      if (value && !newParams.has(key)) newParams.set(key, value);
    });
  }
  Object.entries(updates).forEach(([key, value]) => {
    if (value === '' || value === undefined || value === null) {
      newParams.delete(key);
      return;
    }

    if (Array.isArray(value) && value.length === 0) {
      newParams.delete(key);
      return;
    }

    const serialized = serializeParamValue(value);
    if (serialized === undefined) {
      newParams.delete(key);
    } else {
      newParams.set(key, serialized);
    }
  });
  setSearchParams(newParams);
};

export const getParam = (
  searchParams: URLSearchParams,
  key: string,
  fallback: string | undefined = undefined
): string | undefined => {
  return searchParams.get(key) || fallback;
};

const DOCUMENTS_LIST_FILTER_KEYS = [
  'dateStart',
  'dateEnd',
  'page',
  'size',
  'warehouseId',
  'city',
] as const;

export const buildDocumentsListSearch = (
  searchParams: URLSearchParams
): string => {
  const params = new URLSearchParams();
  DOCUMENTS_LIST_FILTER_KEYS.forEach(key => {
    const value = searchParams.get(key);
    if (value) {
      params.set(key, value);
    }
  });
  return params.toString();
};

export const documentsListPath = (searchParams: URLSearchParams): string => {
  const returnTo = searchParams.get('returnTo');
  if (!returnTo) {
    return '/warehouse/documents';
  }
  return `/warehouse/documents?${returnTo}`;
};
