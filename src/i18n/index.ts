import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enCredits from './locales/en/credits.json';
import zhHantCredits from './locales/zh-Hant/credits.json';

const TRADITIONAL_CHINESE_PREFIXES = ['zh-hant', 'zh-tw', 'zh-hk', 'zh-mo'] as const;

function isTraditionalChinese(lng: string): boolean {
  const normalized = lng.toLowerCase();
  return TRADITIONAL_CHINESE_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

function toSupportedLng(lng: string): 'en' | 'zh-Hant' {
  return isTraditionalChinese(lng) ? 'zh-Hant' : 'en';
}

function syncDocumentLang(lng: string) {
  document.documentElement.lang = toSupportedLng(lng);
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { credits: enCredits },
      'zh-Hant': { credits: zhHantCredits },
    },
    supportedLngs: ['en', 'zh-Hant'],
    fallbackLng: 'en',
    ns: ['credits'],
    defaultNS: 'credits',
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    detection: {
      order: ['navigator'],
      caches: [],
      convertDetectedLanguage: lng => (isTraditionalChinese(lng) ? 'zh-Hant' : lng),
    },
  })
  .then(() => {
    syncDocumentLang(i18n.resolvedLanguage ?? i18n.language);
  });

i18n.on('languageChanged', syncDocumentLang);

export default i18n;
