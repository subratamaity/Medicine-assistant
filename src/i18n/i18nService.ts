import { en } from './en';
import { hi } from './hi';
import { bn } from './bn';

export type Language = 'en' | 'hi' | 'bn';

const translations = {
  en,
  hi,
  bn,
};

export const i18nService = {
  getTranslation: (language: Language) => {
    return translations[language] || translations['en'];
  },

  getSupportedLanguages: () => [
    { code: 'en' as Language, name: 'English', nativeName: 'English' },
    { code: 'hi' as Language, name: 'Hindi', nativeName: 'हिंदी' },
    { code: 'bn' as Language, name: 'Bengali', nativeName: 'বাংলা' },
  ],

  getDefaultLanguage: (): Language => {
    const saved = localStorage.getItem('preferredLanguage');
    if (saved && (saved === 'en' || saved === 'hi' || saved === 'bn')) {
      return saved as Language;
    }
    return 'en';
  },

  setPreferredLanguage: (language: Language) => {
    localStorage.setItem('preferredLanguage', language);
  },
};
