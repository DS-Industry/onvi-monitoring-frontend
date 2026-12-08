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

/** Logout clears storage but keeps UI language across re-login. */
export function clearLocalStoragePreservingLanguage(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  const language = getStoredLanguage();
  localStorage.clear();
  setStoredLanguage(language);
}
