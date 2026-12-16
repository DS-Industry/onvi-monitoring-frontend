import { FILTER_STORAGE_PREFIX } from '@/utils/filterStorage';

export const LANGUAGE_STORAGE_KEY = 'language';

export type AppLanguage = 'ru' | 'en';

/** Normalize any locale tag to the two app languages; default Russian. */
export function normalizeAppLanguage(language?: string | null): AppLanguage {
  if (!language) {
    return 'ru';
  }
  const normalized = language.toLowerCase();
  if (normalized.startsWith('ru')) {
    return 'ru';
  }
  if (normalized.startsWith('en')) {
    return 'en';
  }
  return 'ru';
}

export function getStoredLanguage(): AppLanguage {
  if (typeof localStorage === 'undefined') {
    return 'ru';
  }
  const stored =
    localStorage.getItem(LANGUAGE_STORAGE_KEY) ??
    localStorage.getItem('i18nextLng');
  return normalizeAppLanguage(stored);
}

export function setStoredLanguage(language: string): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(
    LANGUAGE_STORAGE_KEY,
    normalizeAppLanguage(language)
  );
}

/** Table column choices: `visibleColumns-<table>` and ColumnSelectorV2 keys. */
const COLUMN_PREFERENCE_PREFIX = 'visibleColumns-';
const COLUMN_PREFERENCE_V2 = /-columns(-v\d+)?$/;

const isPreservedOnLogout = (key: string): boolean =>
  key === LANGUAGE_STORAGE_KEY ||
  key.startsWith(COLUMN_PREFERENCE_PREFIX) ||
  key.startsWith(FILTER_STORAGE_PREFIX) ||
  COLUMN_PREFERENCE_V2.test(key);

/**
 * Logout clears storage but keeps browser preferences across re-login:
 * UI language, table columns and remembered geography filters.
 */
export function clearLocalStoragePreservingPreferences(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  const language = getStoredLanguage();
  const preserved: Array<[string, string]> = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    const value = key === null ? null : localStorage.getItem(key);
    if (key !== null && value !== null && isPreservedOnLogout(key)) {
      preserved.push([key, value]);
    }
  }
  localStorage.clear();
  preserved.forEach(([key, value]) => localStorage.setItem(key, value));
  setStoredLanguage(language);
}
