import { Language, i18nService } from '../../i18n/i18nService';

interface LanguageSelectorProps {
  currentLanguage: Language;
  onLanguageChange: (language: Language) => void;
}

export function LanguageSelector({ currentLanguage, onLanguageChange }: LanguageSelectorProps) {
  const languages = i18nService.getSupportedLanguages();

  return (
    <div className="flex gap-2 justify-center flex-wrap">
      {languages.map((lang) => (
        <button
          key={lang.code}
          onClick={() => onLanguageChange(lang.code)}
          className={`
            px-6 py-3 rounded-lg font-semibold text-lg
            transition-all duration-200
            ${currentLanguage === lang.code
              ? 'bg-medical-700 text-white shadow-lg'
              : 'bg-white text-medical-700 border-2 border-medical-700 hover:bg-medical-50'
            }
            focus:outline-none focus:ring-2 focus:ring-medical-500 focus:ring-offset-2
            min-h-14 min-w-20
          `}
          aria-pressed={currentLanguage === lang.code}
          title={`Select ${lang.name}`}
        >
          {lang.nativeName}
        </button>
      ))}
    </div>
  );
}
