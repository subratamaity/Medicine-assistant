import { useCallback, useEffect, useState } from 'react';
import { Language, i18nService } from '../../i18n/i18nService';
import { medicineCatalogue } from '../../data/medicineCatalogue';
import { SavedMedicine, storageService } from '../../services/storageService';
import { PageHeader } from '../Layout/PageHeader';
import { MedicineInfo } from '../Results/MedicineInfo';

interface MyMedicinesProps {
  language: Language;
  onBack: () => void;
}

const DATE_LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' };

function SavedPhoto({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  return url ? <img src={url} alt="" className="w-full rounded-lg shadow-md" /> : null;
}

export function MyMedicines({ language, onBack }: MyMedicinesProps) {
  const t = i18nService.getTranslation(language);
  const [records, setRecords] = useState<SavedMedicine[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRecords(await storageService.list());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.confirmDelete)) return;
    await storageService.remove(id);
    setOpenId(null);
    await load();
  };

  const open = records?.find((r) => r.id === openId);
  const openMedicine = open && medicineCatalogue.find((m) => m.id === open.medicineId);

  return (
    <div className="min-h-screen bg-gradient-to-b from-medical-50 to-white flex flex-col">
      <PageHeader title={t.myMedicines} backLabel={t.back} onBack={onBack} />

      <main className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 space-y-5">
        {loadFailed && (
          <p role="alert" className="text-xl text-red-900 bg-red-50 border-2 border-red-300 rounded-lg p-4">
            {t.loadError}
          </p>
        )}

        {records && records.length === 0 && (
          <p className="text-xl text-gray-700 text-center bg-white rounded-lg shadow-md p-6">
            {t.noSavedMedicines}
          </p>
        )}

        {open && openMedicine ? (
          <MedicineInfo
            t={t}
            language={language}
            medicine={openMedicine}
            backLabel={t.backToList}
            onBack={() => setOpenId(null)}
            actions={
              <>
                {open.photo && <SavedPhoto blob={open.photo} />}
                <button
                  onClick={() => handleDelete(open.id)}
                  className="w-full px-8 py-5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xl font-bold focus:outline-none focus:ring-4 focus:ring-red-400"
                >
                  🗑️ {t.delete}
                </button>
              </>
            }
          />
        ) : (
          records?.map((record) => {
            const medicine = medicineCatalogue.find((m) => m.id === record.medicineId);
            if (!medicine) return null;
            return (
              <button
                key={record.id}
                onClick={() => setOpenId(record.id)}
                className="w-full text-left bg-white rounded-lg shadow-md border-2 border-medical-700 p-5 space-y-2 hover:bg-medical-50 focus:outline-none focus:ring-4 focus:ring-medical-500"
              >
                {record.photo && <SavedPhoto blob={record.photo} />}
                <p className="text-2xl font-bold text-gray-900">
                  {medicine.nameLocal[language]}{' '}
                  <span className="text-xl font-semibold text-gray-700">
                    {medicine.strengthValue} {medicine.strengthUnit}
                  </span>
                </p>
                <p className="text-base text-gray-600">
                  {t.savedOn}: {new Date(record.savedAt).toLocaleDateString(DATE_LOCALES[language])}
                </p>
                <p className="text-lg text-medical-700 font-semibold">{t.viewDetails} →</p>
              </button>
            );
          })
        )}

        <p className="text-center text-gray-600">{t.dataLocalNote}</p>
      </main>
    </div>
  );
}
