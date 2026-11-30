import { useEffect, useRef, useState } from 'react';
import { Language, i18nService } from '../../i18n/i18nService';
import { recognizeText } from '../../services/ocrService';
import { findMatches } from '../../services/medicineService';
import type { MedicineMatch } from '../../types/medicine';
import { MatchList } from '../Results/MatchList';
import { MedicineInfo } from '../Results/MedicineInfo';
import { SaveControls } from '../Results/SaveControls';
import { PageHeader } from '../Layout/PageHeader';
import { CameraCapture } from './CameraCapture';

interface ScannerProps {
  language: Language;
  onBack: () => void;
}

type Stage = 'choose' | 'camera' | 'processing' | 'result' | 'matches' | 'info';

export function Scanner({ language, onBack }: ScannerProps) {
  const t = i18nService.getTranslation(language);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>('choose');
  const [matches, setMatches] = useState<MedicineMatch[]>([]);
  const [selected, setSelected] = useState<MedicineMatch | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [failed, setFailed] = useState(false);
  const [errorDetail, setErrorDetail] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const processImage = async (image: Blob) => {
    setImageBlob(image);
    setPreviewUrl(URL.createObjectURL(image));
    setProgress(0);
    setFailed(false);
    setStage('processing');

    try {
      const result = await recognizeText(image, setProgress);
      setText(result.text);
      setConfidence(result.confidence);
    } catch (err) {
      console.error('OCR failed:', err);
      setErrorDetail(err instanceof Error ? err.message : String(err));
      setFailed(true);
      setText('');
    }
    setStage('result');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) processImage(file);
  };

  const handleFindMedicine = () => {
    setMatches(findMatches(text));
    setStage('matches');
  };

  const reset = () => {
    setPreviewUrl(null);
    setImageBlob(null);
    setText('');
    setMatches([]);
    setSelected(null);
    setFailed(false);
    setErrorDetail('');
    setStage('choose');
  };

  const bigButton =
    'w-full px-8 py-6 rounded-lg text-white text-2xl font-bold shadow-lg focus:outline-none focus:ring-4 focus:ring-medical-500 focus:ring-offset-2';

  return (
    <div className="min-h-screen bg-gradient-to-b from-medical-50 to-white flex flex-col">
      <PageHeader title={t.scanMedicine} backLabel={t.back} onBack={onBack} />

      <main className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 space-y-6">
        {stage === 'choose' && (
          <>
            <p className="text-xl text-gray-700 text-center">{t.scanHint}</p>
            <button
              onClick={() => setStage('camera')}
              className={`${bigButton} bg-medical-700 hover:bg-medical-800`}
            >
              📷 {t.openCamera}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`${bigButton} bg-medical-500 hover:bg-medical-600`}
            >
              🖼️ {t.uploadImage}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </>
        )}

        {stage === 'camera' && (
          <CameraCapture
            labels={{
              capture: t.takePhoto,
              cancel: t.cancel,
              cameraError: t.cameraError,
            }}
            onCapture={processImage}
            onCancel={() => setStage('choose')}
          />
        )}

        {stage === 'processing' && (
          <div className="space-y-4 text-center" role="status" aria-live="polite">
            {previewUrl && (
              <img src={previewUrl} alt="" className="w-full rounded-lg shadow-md" />
            )}
            <p className="text-2xl font-semibold text-gray-800">
              {t.reading} {progress}%
            </p>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div
                className="bg-medical-700 h-4 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-gray-600">{t.firstTimeNote}</p>
          </div>
        )}

        {stage === 'result' && (
          <div className="space-y-4">
            {previewUrl && (
              <img src={previewUrl} alt="" className="w-full rounded-lg shadow-md" />
            )}

            {failed ? (
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4 text-xl text-red-900">
                {t.ocrError}
                {errorDetail && (
                  <p className="mt-2 text-sm font-mono break-words">{errorDetail}</p>
                )}
              </div>
            ) : (
              <>
                <label htmlFor="ocr-text" className="block text-2xl font-semibold text-gray-800">
                  {t.extractedText}
                </label>
                <p className="text-lg text-gray-600">{t.checkTextHint}</p>
                <textarea
                  id="ocr-text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={8}
                  className="w-full p-4 text-xl rounded-lg border-2 border-medical-700 focus:outline-none focus:ring-4 focus:ring-medical-500"
                />
                {text === '' && (
                  <p className="text-lg text-yellow-900 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3">
                    {t.noTextFound}
                  </p>
                )}
                {text !== '' && confidence < 60 && (
                  <p className="text-lg text-yellow-900 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3">
                    {t.lowConfidence}
                  </p>
                )}
              </>
            )}

            {!failed && text.trim() !== '' && (
              <button
                onClick={handleFindMedicine}
                className={`${bigButton} bg-green-700 hover:bg-green-800`}
              >
                🔍 {t.findMedicine}
              </button>
            )}

            <button
              onClick={reset}
              className={`${bigButton} bg-medical-700 hover:bg-medical-800`}
            >
              🔄 {t.scanAgain}
            </button>
          </div>
        )}

        {stage === 'matches' && (
          <div className="space-y-4">
            <MatchList
              t={t}
              language={language}
              matches={matches}
              onSelect={(m) => {
                setSelected(m);
                setStage('info');
              }}
              onScanAgain={reset}
            />
            <button
              onClick={() => setStage('result')}
              className="w-full px-8 py-4 rounded-lg border-2 border-medical-700 text-medical-700 text-xl font-bold focus:outline-none focus:ring-4 focus:ring-medical-500"
            >
              ✏️ {t.extractedText}
            </button>
          </div>
        )}

        {stage === 'info' && selected && (
          <MedicineInfo
            t={t}
            language={language}
            medicine={selected.medicine}
            warning={
              selected.strengthStatus === 'different'
                ? t.strengthDiffers
                    .replace('{found}', selected.detectedStrengths.join(', '))
                    .replace(
                      '{expected}',
                      `${selected.medicine.strengthValue} ${selected.medicine.strengthUnit}`
                    )
                : undefined
            }
            actions={<SaveControls t={t} match={selected} photo={imageBlob} />}
            backLabel={t.backToResults}
            onBack={() => setStage('matches')}
          />
        )}
      </main>
    </div>
  );
}
