import type { Translations } from '../../i18n/en';
import type { Language } from '../../i18n/i18nService';
import type { MedicineMatch } from '../../types/medicine';

interface MatchListProps {
  t: Translations;
  language: Language;
  matches: MedicineMatch[];
  onSelect: (match: MedicineMatch) => void;
  onScanAgain: () => void;
}

export function MatchList({ t, language, matches, onSelect, onScanAgain }: MatchListProps) {
  const confidenceLabel = {
    high: t.matchHigh,
    medium: t.matchMedium,
    low: t.matchLow,
  };
  const confidenceStyle = {
    high: 'bg-green-100 text-green-900 border-green-600',
    medium: 'bg-yellow-100 text-yellow-900 border-yellow-600',
    low: 'bg-orange-100 text-orange-900 border-orange-600',
  };

  if (matches.length === 0) {
    return (
      <div className="space-y-4">
        <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-5 space-y-2">
          <p className="text-2xl font-semibold text-yellow-900">{t.noMatchTitle}</p>
          <p className="text-xl text-yellow-900">{t.noMatchBody}</p>
        </div>
        <button
          onClick={onScanAgain}
          className="w-full px-8 py-6 rounded-lg bg-medical-700 hover:bg-medical-800 text-white text-2xl font-bold focus:outline-none focus:ring-4 focus:ring-medical-500"
        >
          🔄 {t.scanAgain}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-800">{t.possibleMatches}</h2>
      <p className="text-lg text-gray-600">{t.verifyOnPack}</p>

      {matches.map((m) => (
        <button
          key={m.medicine.id}
          onClick={() => onSelect(m)}
          className="w-full text-left bg-white rounded-lg shadow-md border-2 border-medical-700 p-5 space-y-2 hover:bg-medical-50 focus:outline-none focus:ring-4 focus:ring-medical-500"
        >
          <p className="text-2xl font-bold text-gray-900">
            {m.medicine.nameLocal[language]}{' '}
            <span className="text-xl font-semibold text-gray-700">
              {m.medicine.strengthValue} {m.medicine.strengthUnit}
            </span>
          </p>
          <span
            className={`inline-block px-3 py-1 rounded-full border-2 text-base font-semibold ${confidenceStyle[m.confidence]}`}
          >
            {confidenceLabel[m.confidence]}
          </span>
          <p className="text-lg text-medical-700 font-semibold">{t.viewDetails} →</p>
        </button>
      ))}

      <button
        onClick={onScanAgain}
        className="w-full px-8 py-5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-900 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-gray-400"
      >
        🔄 {t.scanAgain}
      </button>
    </div>
  );
}
