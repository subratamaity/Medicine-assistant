import { useRef, useState } from 'react';
import { Language, i18nService } from '../../i18n/i18nService';
import { recognizeText } from '../../services/ocrService';
import { findMatches } from '../../services/medicineService';
import {
  extractMedicineCandidates,
  type MedicineNameCandidate,
} from '../../services/medicineNameService';
import {
  lookupOnlineMedicine,
  type OnlineMedicineData,
} from '../../services/onlineMedicineService';
import type { MedicineMatch } from '../../types/medicine';
import { MedicineDetails, type MedicineDetailsData } from '../Results/MedicineDetails';
import { SaveControls } from '../Results/SaveControls';
import { PageHeader } from '../Layout/PageHeader';
import { CameraCapture } from './CameraCapture';

interface ScannerProps {
  language: Language;
  onBack: () => void;
}

type Stage = 'choose' | 'camera' | 'processing' | 'result';
type LookupStatus = 'idle' | 'loading' | 'found' | 'not-found' | 'warming' | 'error';

interface CandidateLookup {
  candidate: MedicineNameCandidate;
  data: OnlineMedicineData;
}

function hasOnlineRecord(data: OnlineMedicineData): boolean {
  return (
    data.tata1mg !== undefined ||
    data.pharmacy !== undefined ||
    data.rxNorm.length > 0 ||
    data.label !== undefined
  );
}

function localMedicineDetails(match: MedicineMatch, language: Language): MedicineDetailsData {
  const medicine = match.medicine;
  return {
    composition: `${medicine.name} ${medicine.strengthValue} ${medicine.strengthUnit}`,
    uses: medicine.uses[language],
    warnings: medicine.safety[language].join('\n'),
    manufacturer: medicine.manufacturer,
    demoData: true,
  };
}

function firstValue(values?: string[]): string | undefined {
  return values?.find((value) => value.trim())?.trim().slice(0, 2400);
}

function onlineMedicineDetails(
  lookup: CandidateLookup
): MedicineDetailsData {
  const { data } = lookup;
  const label = data.label;
  const tata1mg = data.tata1mg;
  const pharmacy = data.pharmacy;
  const productTypes = label?.openfda?.product_type ?? [];
  const productType = productTypes.map((value) => value.toUpperCase()).join(' ');
  const prescriptionStatus =
    tata1mg?.prescriptionStatus ??
    pharmacy?.prescriptionStatus ??
    (productType.includes('PRESCRIPTION')
      ? 'Rx'
      : productType.includes('OTC')
        ? 'OTC'
        : undefined);
  const sources = [
    tata1mg && { name: 'Tata 1mg', url: tata1mg.sourceUrl },
    pharmacy && { name: 'PharmEasy', url: pharmacy.sourceUrl },
    label && {
      name: 'openFDA',
      url: `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(`openfda.brand_name.exact:"${lookup.candidate.name}" OR openfda.generic_name.exact:"${lookup.candidate.name}"`)}&limit=1`,
    },
    data.rxNorm[0] && {
      name: 'RxNorm',
      url: `https://rxnav.nlm.nih.gov/REST/rxcui/${encodeURIComponent(data.rxNorm[0].rxcui)}/properties.json`,
    },
  ].filter((source): source is { name: string; url: string } => Boolean(source));

  return {
    composition:
      tata1mg?.composition ??
      pharmacy?.composition ??
      firstValue(label?.active_ingredient) ??
      firstValue(label?.openfda?.generic_name) ??
      data.rxNorm[0]?.name,
    uses: firstValue(label?.indications_and_usage),
    dosage: firstValue(label?.dosage_and_administration),
    sideEffects: firstValue(label?.adverse_reactions),
    warnings: [
      firstValue(label?.warnings) ?? firstValue(label?.warnings_and_cautions),
      firstValue(label?.precautions),
      firstValue(label?.contraindications),
    ]
      .filter(Boolean)
      .join('\n\n'),
    storage: firstValue(label?.storage_and_handling),
    manufacturer:
      tata1mg?.manufacturer ??
      pharmacy?.manufacturer ?? firstValue(label?.openfda?.manufacturer_name),
    prescriptionStatus,
    sources,
    demoData: false,
  };
}

export function Scanner({ language, onBack }: ScannerProps) {
  const t = i18nService.getTranslation(language);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lookupRequestRef = useRef(0);

  const [stage, setStage] = useState<Stage>('choose');
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [progress, setProgress] = useState(0);
  const [candidates, setCandidates] = useState<MedicineNameCandidate[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<MedicineMatch | null>(null);
  const [selectedOnline, setSelectedOnline] = useState<CandidateLookup | null>(null);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const [lookupError, setLookupError] = useState('');
  const [failed, setFailed] = useState(false);

  const searchOnlineCandidates = (medicineCandidates: MedicineNameCandidate[]) => {
    const requestId = ++lookupRequestRef.current;
    const queryCandidates = medicineCandidates.slice(0, 5);
    const pharmacyCandidate =
      queryCandidates.find(
        ({ kind, pharmacyLookup }) =>
          pharmacyLookup !== false && (kind === 'brand' || kind === 'combination')
      ) ?? (queryCandidates[0]?.pharmacyLookup === false ? undefined : queryCandidates[0]);
    const tata1mgCandidate =
      queryCandidates.find(({ kind }) => kind === 'brand' || kind === 'combination') ??
      queryCandidates[0];
    setLookupStatus('loading');
    setSelectedOnline(null);
    setLookupError('');

    void Promise.allSettled(
      queryCandidates.map(async (candidate) => ({
        candidate,
        data: await lookupOnlineMedicine(
          candidate.name,
          candidate === pharmacyCandidate && candidate.pharmacyLookup !== false,
          candidate === tata1mgCandidate
        ),
      }))
    ).then((results) => {
      if (requestId !== lookupRequestRef.current) return;
      const fulfilled = results
        .filter(
          (result): result is PromiseFulfilledResult<CandidateLookup> =>
            result.status === 'fulfilled'
        )
        .map((result) => result.value);
      const rejected = results.filter(
        (result): result is PromiseRejectedResult => result.status === 'rejected'
      );
      const sourceErrors = fulfilled.flatMap(({ data }) => data.sourceErrors);
      const lookupErrors = [
        ...sourceErrors,
        ...rejected.map((result) =>
          result.reason instanceof Error ? result.reason.message : String(result.reason)
        ),
      ];
      const specificCandidate = queryCandidates.find(
        ({ kind }) => kind === 'brand' || kind === 'combination'
      );
      const bestMatch = specificCandidate
        ? fulfilled.find(
            ({ candidate, data }) =>
              candidate.name === specificCandidate.name && hasOnlineRecord(data)
          )
        : fulfilled.find(({ data }) => hasOnlineRecord(data));

      if (bestMatch) {
        setSelectedOnline(bestMatch);
        setLookupError(lookupErrors.join(' '));
        setLookupStatus('found');
      } else if (
        lookupErrors.some((error) => error.includes('sitemap index is still being populated'))
      ) {
        const otherErrors = lookupErrors.filter(
          (error) => !error.includes('sitemap index is still being populated')
        );
        const warningParts = [t.tata1mgIndexWarming];
        if (otherErrors.length) warningParts.push(t.onlineSourceWarning, ...otherErrors);
        setLookupError(warningParts.join(' '));
        setLookupStatus('warming');
      } else if (lookupErrors.length > 0) {
        setLookupError(lookupErrors.join(' ') || t.onlineLookupError);
        setLookupStatus('error');
      } else {
        setLookupStatus('not-found');
      }
    });
  };

  const processImage = async (image: Blob) => {
    lookupRequestRef.current++;
    setImageBlob(image);
    setProgress(0);
    setCandidates([]);
    setSelectedMatch(null);
    setSelectedOnline(null);
    setLookupStatus('idle');
    setFailed(false);
    setStage('processing');

    try {
      const result = await recognizeText(image, setProgress);
      const ocrTexts = [result.text, ...result.alternatives];
      const medicineCandidates = extractMedicineCandidates(ocrTexts).slice(0, 5);
      setCandidates(medicineCandidates);

      const brandCandidate = medicineCandidates.find(({ kind }) => kind === 'brand');
      const ingredientCount = medicineCandidates.filter(
        ({ kind }) => kind === 'ingredient'
      ).length;
      const fullTextMatches = findMatches(ocrTexts.join('\n'));
      const brandAliasMatch = brandCandidate
        ? findMatches(brandCandidate.name)[0]
        : undefined;
      const localMatch = brandCandidate
        ? fullTextMatches.find(
            ({ medicine, confidence, strengthStatus }) =>
              medicine.id === brandAliasMatch?.medicine.id &&
              confidence === 'high' &&
              strengthStatus === 'match'
          ) ?? null
        : ingredientCount <= 1
          ? fullTextMatches.find(
              ({ confidence, strengthStatus }) =>
                confidence === 'high' && strengthStatus === 'match'
            ) ?? null
          : null;

      if (localMatch) {
        setSelectedMatch(localMatch);
        setLookupStatus('found');
      } else if (medicineCandidates.length > 0) {
        searchOnlineCandidates(medicineCandidates);
      } else {
        setLookupStatus('not-found');
      }
    } catch (error) {
      console.error('OCR failed:', error);
      setFailed(true);
      setLookupStatus('error');
    }

    setStage('result');
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void processImage(file);
  };

  const reset = () => {
    lookupRequestRef.current++;
    setImageBlob(null);
    setCandidates([]);
    setSelectedMatch(null);
    setSelectedOnline(null);
    setLookupStatus('idle');
    setLookupError('');
    setFailed(false);
    setStage('choose');
  };

  const bigButton =
    'w-full rounded-lg px-8 py-6 text-2xl font-bold text-white shadow-lg focus:outline-none focus:ring-4 focus:ring-medical-500 focus:ring-offset-2';
  const primaryCandidate = candidates[0];
  const localDetails = selectedMatch
    ? localMedicineDetails(selectedMatch, language)
    : null;
  const onlineDetails =
    selectedOnline && selectedOnline.data
      ? onlineMedicineDetails(selectedOnline)
      : null;
  const candidateName = selectedMatch
    ? candidates[0]?.name ?? selectedMatch.medicine.name
    : selectedOnline?.candidate.name ?? primaryCandidate?.name;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-medical-50 to-white">
      <PageHeader title={t.scanMedicine} backLabel={t.back} onBack={onBack} />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-6 py-8">
        {stage === 'choose' && (
          <>
            <p className="text-center text-xl text-gray-700">{t.scanHint}</p>
            <p className="rounded border-2 border-blue-200 bg-blue-50 p-3 text-base text-blue-900">
              {t.localOcrDownloadNote}
            </p>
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
            <p className="text-2xl font-semibold text-gray-800">
              {t.reading} {progress}%
            </p>
            <div className="h-4 w-full rounded-full bg-gray-200">
              <div
                className="h-4 rounded-full bg-medical-700 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-gray-600">{t.firstTimeNote}</p>
          </div>
        )}

        {stage === 'result' && (
          <div className="space-y-5" aria-live="polite">
            {failed ? (
              <p className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4 text-xl text-yellow-900">
                {t.noMedicineDetected}
              </p>
            ) : selectedMatch && localDetails ? (
              <>
                <MedicineDetails
                  t={t}
                  name={candidateName ?? selectedMatch.medicine.name}
                  data={localDetails}
                />
                {imageBlob && (
                  <SaveControls t={t} match={selectedMatch} photo={imageBlob} />
                )}
              </>
            ) : candidateName ? (
              <>
                {lookupStatus === 'found' && selectedOnline && onlineDetails ? (
                  <>
                    {lookupError && (
                      <p className="rounded border-2 border-yellow-300 bg-yellow-50 p-3 text-yellow-900">
                        {t.onlineSourceWarning} {lookupError}
                      </p>
                    )}
                    <MedicineDetails
                      t={t}
                      name={
                        selectedOnline.data.tata1mg?.name ??
                        selectedOnline.data.pharmacy?.name ??
                        candidateName
                      }
                      data={onlineDetails}
                      warning={t.productMatchWarning}
                    />
                  </>
                ) : (
                  <section className="space-y-4 rounded-lg border-2 border-medical-700 bg-white p-5">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-wide text-medical-700">
                        {t.possibleMedicineName}
                      </p>
                      <h2 className="text-3xl font-bold text-gray-900">{candidateName}</h2>
                    </div>
                    {lookupStatus === 'loading' && (
                      <p className="text-lg text-gray-700">{t.searchingOnline}</p>
                    )}
                    {lookupStatus === 'not-found' && (
                      <p className="text-lg text-yellow-900">{t.onlineRecordNotFound}</p>
                    )}
                    {lookupStatus === 'warming' && (
                      <p className="rounded border-2 border-yellow-300 bg-yellow-50 p-3 text-yellow-900">
                        {lookupError}
                      </p>
                    )}
                    {lookupStatus === 'error' && (
                      <p className="text-lg text-red-900">
                        {t.onlineLookupError} {lookupError}
                      </p>
                    )}
                    <p className="text-sm text-gray-600">{t.onlineLookupPrivacy}</p>
                    <div className="flex flex-wrap gap-4">
                      <a
                        className="text-blue-800 underline"
                        href={`https://rxnav.nlm.nih.gov/REST/drugs.json?name=${encodeURIComponent(candidateName)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t.searchRxNorm}
                      </a>
                      <a
                        className="text-blue-800 underline"
                        href={`https://api.fda.gov/drug/label.json?search=${encodeURIComponent(`openfda.brand_name.exact:"${candidateName}" OR openfda.generic_name.exact:"${candidateName}"`)}&limit=1`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t.searchOpenFda}
                      </a>
                    </div>
                  </section>
                )}
              </>
            ) : (
              <p className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4 text-xl text-yellow-900">
                {t.noMedicineDetected}
              </p>
            )}

            <button
              onClick={reset}
              className={`${bigButton} bg-medical-700 hover:bg-medical-800`}
            >
              🔄 {t.scanAgain}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
