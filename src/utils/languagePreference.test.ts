/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  LANGUAGE_STORAGE_KEY,
  clearLocalStoragePreservingPreferences,
  getStoredLanguage,
  normalizeAppLanguage,
  setStoredLanguage,
} from './languagePreference';

describe('normalizeAppLanguage', () => {
  it('should default to ru when language is missing', () => {
    expect(normalizeAppLanguage(undefined)).toBe('ru');
    expect(normalizeAppLanguage(null)).toBe('ru');
    expect(normalizeAppLanguage('')).toBe('ru');
  });

  it('should map locale tags to ru or en', () => {
    expect(normalizeAppLanguage('ru-RU')).toBe('ru');
    expect(normalizeAppLanguage('en-US')).toBe('en');
    expect(normalizeAppLanguage('de')).toBe('ru');
  });
});

describe('language storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should persist language under the shared key', () => {
    setStoredLanguage('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(getStoredLanguage()).toBe('en');
  });

  it('should migrate legacy i18nextLng when language key is absent', () => {
    localStorage.setItem('i18nextLng', 'en-US');
    expect(getStoredLanguage()).toBe('en');
  });

  it('should keep language after clearing localStorage on logout', () => {
    setStoredLanguage('ru');
    localStorage.setItem('token', 'secret');
    clearLocalStoragePreservingPreferences();
    expect(localStorage.getItem('token')).toBeNull();
    expect(getStoredLanguage()).toBe('ru');
  });

  it('should keep filters and table columns when clearing on logout', () => {
    localStorage.setItem('token', 'secret');
    localStorage.setItem('onvi:filter:city', '5');
    localStorage.setItem('visibleColumns-tech-tasks', '["a"]');
    localStorage.setItem('tech-tasks-columns-v2', '["b"]');
    clearLocalStoragePreservingPreferences();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('onvi:filter:city')).toBe('5');
    expect(localStorage.getItem('visibleColumns-tech-tasks')).toBe('["a"]');
    expect(localStorage.getItem('tech-tasks-columns-v2')).toBe('["b"]');
  });

  it('should fall back to ru after clear when nothing was stored', () => {
    clearLocalStoragePreservingPreferences();
    expect(getStoredLanguage()).toBe('ru');
  });
});
