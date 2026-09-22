import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en/common.json';
import zhHantCommon from './locales/zh-Hant/common.json';
import enSummary from './locales/en/summary.json';
import zhHantSummary from './locales/zh-Hant/summary.json';
import enBeckonMoonlight from './locales/en/beckonMoonlight.json';
import zhHantBeckonMoonlight from './locales/zh-Hant/beckonMoonlight.json';
import enMillennialDecay from './locales/en/millennialDecay.json';
import zhHantMillennialDecay from './locales/zh-Hant/millennialDecay.json';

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
      en: {
        common: enCommon,
        summary: enSummary,
        beckonMoonlight: enBeckonMoonlight,
        millennialDecay: enMillennialDecay,
      },
      'zh-Hant': {
        common: zhHantCommon,
        summary: zhHantSummary,
        beckonMoonlight: zhHantBeckonMoonlight,
        millennialDecay: zhHantMillennialDecay,
      },
    },
    supportedLngs: ['en', 'zh-Hant'],
    fallbackLng: 'en',
    ns: ['common', 'summary', 'beckonMoonlight', 'millennialDecay'],
    defaultNS: 'common',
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
