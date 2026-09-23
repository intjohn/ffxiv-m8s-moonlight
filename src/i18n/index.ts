import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import type { Resource } from 'i18next';

const TRADITIONAL_CHINESE_PREFIXES = ['zh-hant', 'zh-tw', 'zh-hk', 'zh-mo'] as const;

const localeModules = import.meta.glob<Record<string, unknown>>('./locales/*/*.json', {
  eager: true,
  import: 'default',
});

function loadLocaleResources() {
  const resources: Record<string, Record<string, Record<string, unknown>>> = {};
  const namespaces = new Set<string>();

  for (const [path, content] of Object.entries(localeModules)) {
    const match = path.match(/^\.\/locales\/([^/]+)\/([^/]+)\.json$/);
    if (!match) continue;
    const [, language, namespace] = match;
    (resources[language] ??= {})[namespace] = content;
    namespaces.add(namespace);
  }

  return { resources: resources as Resource, namespaces: [...namespaces] };
}

const { resources, namespaces } = loadLocaleResources();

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
    resources,
    supportedLngs: ['en', 'zh-Hant'],
    fallbackLng: 'en',
    ns: namespaces,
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
