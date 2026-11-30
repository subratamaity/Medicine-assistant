import type { Translations } from '../../i18n/en';

export interface MedicineDetailsData {
  composition?: string;
  uses?: string;
  dosage?: string;
  sideEffects?: string;
  warnings?: string;
  storage?: string;
  manufacturer?: string;
  prescriptionStatus?: string;
  sourceName?: string;
  sourceUrl?: string;
  sources?: Array<{ name: string; url: string }>;
  demoData?: boolean;
}

interface MedicineDetailsProps {
  t: Translations;
  name: string;
  data: MedicineDetailsData;
  warning?: string;
}

export function MedicineDetails({ t, name, data, warning }: MedicineDetailsProps) {
  const sections: Array<[string, string | undefined]> = [
    [t.genericComposition, data.composition],
    [t.usedFor, data.uses],
    [t.dosageInformation, data.dosage],
    [t.sideEffects, data.sideEffects],
    [t.warnings, data.warnings],
    [t.storageInstructions, data.storage],
    [t.manufacturer, data.manufacturer],
    [t.prescriptionStatus, data.prescriptionStatus],
  ];

  return (
    <section className="space-y-4">
      <header className="rounded-lg border-l-4 border-medical-700 bg-white p-5 shadow-md">
        <p className="text-sm font-semibold uppercase tracking-wide text-medical-700">
          {t.possibleMedicineName}
        </p>
        <h2 className="text-3xl font-bold text-gray-900">{name}</h2>
      </header>

      {warning && (
        <p className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4 text-lg text-yellow-900">
          {warning}
        </p>
      )}

      <dl className="space-y-4 rounded-lg bg-white p-5 shadow-md">
        {sections.map(([label, value]) => (
          <div key={label}>
            <dt className="text-lg font-semibold text-medical-700">{label}</dt>
            <dd className="whitespace-pre-wrap break-words text-lg leading-relaxed text-gray-900">
              {value?.trim() || t.infoUnavailable}
            </dd>
          </div>
        ))}
      </dl>

      <div className="space-y-2 rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4 text-lg text-yellow-900">
        <p className="font-semibold">{t.verifyWithPharmacist}</p>
        <p>{data.demoData ? t.demoDataNote : t.onlineMedicineDisclaimer}</p>
        {(data.sources ??
          (data.sourceName && data.sourceUrl
            ? [{ name: data.sourceName, url: data.sourceUrl }]
            : [])
        ).map((source) => (
          <a
            key={source.url}
            className="block font-semibold text-blue-800 underline"
            href={source.url}
            target="_blank"
            rel="noreferrer"
          >
            {t.viewMedicineSource.replace('{source}', source.name)}
          </a>
        ))}
      </div>
    </section>
  );
}
