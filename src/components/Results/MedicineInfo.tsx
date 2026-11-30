import type { ReactNode } from 'react';
import type { Translations } from '../../i18n/en';
import type { Language } from '../../i18n/i18nService';
import type { Medicine } from '../../types/medicine';
import { SpeakButton } from './SpeakButton';

interface MedicineInfoProps {
  t: Translations;
  language: Language;
  medicine: Medicine;
  /** Shown in red above the details, e.g. when the pack strength differs. */
  warning?: string;
  /** Extra actions such as save or delete. */
  actions?: ReactNode;
  backLabel: string;
  onBack: () => void;
}

export function MedicineInfo({
  t,
  language,
  medicine,
  warning,
  actions,
  backLabel,
  onBack,
}: MedicineInfoProps) {
  const strength = `${medicine.strengthValue} ${medicine.strengthUnit}`;
  const speechLines = [
    medicine.nameLocal[language],
    `${t.strength}: ${strength}`,
    `${t.usedFor}: ${medicine.uses[language]}`,
    `${t.safetyInfo}:`,
    ...medicine.safety[language],
    t.verifyWithPharmacist,
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-lg shadow-md border-l-4 border-medical-700 p-5">
        <h2 className="text-3xl font-bold text-gray-900">{medicine.nameLocal[language]}</h2>
        {language !== 'en' && <p className="text-xl text-gray-600">{medicine.name}</p>}
      </div>

      {warning && (
        <div className="bg-red-50 border-2 border-red-400 rounded-lg p-4 text-xl text-red-900">
          ⚠️ {warning}
        </div>
      )}

      <SpeakButton t={t} language={language} lines={speechLines} />

      <dl className="bg-white rounded-lg shadow-md p-5 space-y-4">
        <div>
          <dt className="text-lg font-semibold text-medical-700">{t.strength}</dt>
          <dd className="text-2xl text-gray-900">{strength}</dd>
        </div>
        {medicine.manufacturer && (
          <div>
            <dt className="text-lg font-semibold text-medical-700">{t.manufacturer}</dt>
            <dd className="text-2xl text-gray-900">{medicine.manufacturer}</dd>
          </div>
        )}
        <div>
          <dt className="text-lg font-semibold text-medical-700">{t.usedFor}</dt>
          <dd className="text-xl text-gray-900 leading-relaxed">{medicine.uses[language]}</dd>
        </div>
        <div>
          <dt className="text-lg font-semibold text-medical-700">{t.safetyInfo}</dt>
          <dd>
            <ul className="list-disc pl-6 space-y-2 text-xl text-gray-900 leading-relaxed">
              {medicine.safety[language].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>

      <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 space-y-2 text-lg text-yellow-900">
        <p className="font-semibold">⚠️ {t.verifyWithPharmacist}</p>
        <p>{t.demoDataNote}</p>
      </div>

      {actions}

      <button
        onClick={onBack}
        className="w-full px-8 py-5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-900 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-gray-400"
      >
        ← {backLabel}
      </button>
    </div>
  );
}
