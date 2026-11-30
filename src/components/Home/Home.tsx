import { Language, i18nService } from '../../i18n/i18nService';
import { LanguageSelector } from './LanguageSelector';

interface HomeProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onScanClick: () => void;
  onMyMedicinesClick: () => void;
}

export function Home({
  language,
  onLanguageChange,
  onScanClick,
  onMyMedicinesClick,
}: HomeProps) {
  const t = i18nService.getTranslation(language);

  return (
    <div className="min-h-screen bg-gradient-to-b from-medical-50 to-white flex flex-col">
      {/* Header */}
      <header className="bg-medical-700 text-white p-6 shadow-lg">
        <h1 className="text-4xl font-bold text-center mb-2">{t.appName}</h1>
        <p className="text-lg text-center text-medical-100">{t.appDescription}</p>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-8 max-w-2xl mx-auto w-full">
        {/* Language Selector */}
        <section className="w-full mb-8">
          <h2 className="text-2xl font-semibold text-center mb-4 text-gray-800">
            {t.selectLanguage}
          </h2>
          <LanguageSelector
            currentLanguage={language}
            onLanguageChange={onLanguageChange}
          />
        </section>

        {/* Instructions */}
        <section className="bg-white rounded-lg shadow-md p-6 mb-8 w-full border-l-4 border-medical-700">
          <p className="text-xl leading-relaxed text-gray-700 text-center">
            {t.instructions}
          </p>
        </section>

        {/* Main Action Buttons */}
        <section className="w-full space-y-4 flex flex-col items-center">
          <button
            onClick={onScanClick}
            className={`
              w-full max-w-sm px-8 py-6 rounded-lg
              bg-medical-700 hover:bg-medical-800 text-white
              text-2xl font-bold shadow-lg
              transition-all duration-200 transform hover:scale-105
              focus:outline-none focus:ring-4 focus:ring-medical-500 focus:ring-offset-2
              min-h-20
            `}
            title={t.scanMedicine}
          >
            📷 {t.scanMedicine}
          </button>

          <button
            onClick={onMyMedicinesClick}
            className={`
              w-full max-w-sm px-8 py-6 rounded-lg
              bg-medical-500 hover:bg-medical-600 text-white
              text-2xl font-bold shadow-lg
              transition-all duration-200 transform hover:scale-105
              focus:outline-none focus:ring-4 focus:ring-medical-500 focus:ring-offset-2
              min-h-20
            `}
            title={t.myMedicines}
          >
            💊 {t.myMedicines}
          </button>
        </section>

        {/* Safety Disclaimer */}
        <section className="mt-8 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6 w-full">
          <p className="text-center text-yellow-900 font-semibold mb-2">
            ⚠️ {t.safetyNote}
          </p>
          <p className="text-center text-sm text-yellow-800">
            {t.disclaimer}
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-100 text-center py-4 text-gray-600 text-sm border-t">
        <p>Medicine Assistant v0.1.0 • {t.language}</p>
      </footer>
    </div>
  );
}
