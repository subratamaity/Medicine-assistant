import { useState } from 'react';
import type { Translations } from '../../i18n/en';
import type { MedicineMatch } from '../../types/medicine';
import { resizeImage } from '../../services/imageService';
import { storageService } from '../../services/storageService';

const SAVED_PHOTO_MAX_SIDE = 800;

interface SaveControlsProps {
  t: Translations;
  match: MedicineMatch;
  /** The photo that was scanned, offered for saving. */
  photo: Blob | null;
}

export function SaveControls({ t, match, photo }: SaveControlsProps) {
  const [withPhoto, setWithPhoto] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Information for a different strength must never end up in the saved list.
  if (match.strengthStatus === 'different') {
    return (
      <p className="text-lg text-red-900 bg-red-50 border-2 border-red-300 rounded-lg p-4">
        {t.cannotSaveDifferent}
      </p>
    );
  }

  const handleSave = async () => {
    setStatus('saving');
    try {
      const savedPhoto =
        withPhoto && photo ? await resizeImage(photo, SAVED_PHOTO_MAX_SIDE) : undefined;
      await storageService.save(match.medicine.id, savedPhoto);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-5 space-y-4">
      <p className="text-lg text-gray-700">{t.saveCheckNote}</p>

      {photo && status !== 'saved' && (
        <label className="flex items-center gap-3 text-xl text-gray-900">
          <input
            type="checkbox"
            checked={withPhoto}
            onChange={(e) => setWithPhoto(e.target.checked)}
            className="w-7 h-7"
          />
          {t.alsoSavePhoto}
        </label>
      )}

      {status === 'saved' ? (
        <p role="status" className="text-xl font-semibold text-green-900 bg-green-100 border-2 border-green-600 rounded-lg p-4">
          ✅ {t.savedSuccess}
        </p>
      ) : (
        <button
          onClick={handleSave}
          disabled={status === 'saving'}
          className="w-full px-8 py-5 rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-2xl font-bold shadow-lg focus:outline-none focus:ring-4 focus:ring-green-500 focus:ring-offset-2"
        >
          💾 {t.saveToMyMedicines}
        </button>
      )}

      {status === 'error' && (
        <p role="alert" className="text-lg text-red-900 bg-red-50 border-2 border-red-300 rounded-lg p-3">
          {t.saveError}
        </p>
      )}
    </div>
  );
}
