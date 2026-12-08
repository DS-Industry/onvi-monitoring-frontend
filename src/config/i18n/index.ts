import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enLang from './locales/en/en.json';
import ruLang from './locales/ru/ru.json';
import {
  LANGUAGE_STORAGE_KEY,
  getStoredLanguage,
  setStoredLanguage,
} from '@/utils/languagePreference';

// Migrate legacy i18next key → shared app key before detector runs.
const legacyLanguage =
  typeof localStorage !== 'undefined'
    ? localStorage.getItem('i18nextLng')
    : null;
if (
  typeof localStorage !== 'undefined' &&
  !localStorage.getItem(LANGUAGE_STORAGE_KEY) &&
  legacyLanguage
) {
  setStoredLanguage(legacyLanguage);
}

if (typeof localStorage !== 'undefined' && !localStorage.getItem(LANGUAGE_STORAGE_KEY)) {
  setStoredLanguage('ru');
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    debug: true,
    lng: getStoredLanguage(),
    fallbackLng: 'ru',
    supportedLngs: ['ru', 'en'],
    nonExplicitSupportedLngs: true,
    returnObjects: true,
    detection: {
      // Do not use navigator — browser EN would override the RU product default.
      order: ['localStorage'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    resources: {
      en: {
        translation: enLang,
      },
      ru: {
        translation: ruLang,
      },
    },
  });

export default i18n;
