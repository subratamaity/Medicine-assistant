interface RxNormConcept {
  rxcui: string;
  name: string;
  synonym?: string;
  tty: string;
}

interface RxNormResponse {
  drugGroup?: {
    conceptGroup?: Array<{ conceptProperties?: RxNormConcept[] }>;
  };
}

interface OpenFdaLabel {
  openfda?: {
    brand_name?: string[];
    generic_name?: string[];
    manufacturer_name?: string[];
    product_type?: string[];
  };
  active_ingredient?: string[];
  indications_and_usage?: string[];
  dosage_and_administration?: string[];
  adverse_reactions?: string[];
  contraindications?: string[];
  warnings?: string[];
  warnings_and_cautions?: string[];
  precautions?: string[];
  storage_and_handling?: string[];
}

interface OpenFdaResponse {
  results?: OpenFdaLabel[];
}

export interface OnlineMedicineData {
  name: string;
  rxNorm: RxNormConcept[];
  label?: OpenFdaLabel;
  pharmacy?: PharmacyMedicineRecord;
  tata1mg?: Tata1mgMedicineRecord;
  sourceErrors: string[];
}

export interface PharmacyMedicineRecord {
  name: string;
  composition: string;
  manufacturer?: string;
  dosageForm?: string;
  strength?: string;
  prescriptionStatus?: string;
  sourceUrl: string;
}

export interface Tata1mgMedicineRecord {
  name: string;
  composition?: string;
  manufacturer?: string;
  brand?: string;
  dosageForm?: string;
  strength?: string;
  prescriptionStatus?: string;
  sourceUrl: string;
}

interface PharmacyLookupResponse {
  product: PharmacyMedicineRecord | null;
  tata1mg?: Tata1mgMedicineRecord | null;
  sourceErrors: string[];
}

const RXNORM_API = 'https://rxnav.nlm.nih.gov/REST/drugs.json';
const OPENFDA_API = 'https://api.fda.gov/drug/label.json';
const CACHE_KEY = 'medicine-assistant-online-lookup-v3';
const CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 25;

interface CachedLookup {
  savedAt: number;
  data: OnlineMedicineData;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isPharmacyMedicineRecord(value: unknown): value is PharmacyMedicineRecord {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.composition === 'string' &&
    typeof value.sourceUrl === 'string' &&
    ['manufacturer', 'dosageForm', 'strength', 'prescriptionStatus'].every(
      (key) => value[key] === undefined || typeof value[key] === 'string'
    )
  );
}

function isPharmacyLookupResponse(value: unknown): value is PharmacyLookupResponse {
  return (
    isRecord(value) &&
    (value.product === null || isPharmacyMedicineRecord(value.product)) &&
    (value.tata1mg === undefined ||
      value.tata1mg === null ||
      isTata1mgMedicineRecord(value.tata1mg)) &&
    isStringArray(value.sourceErrors)
  );
}

function isTata1mgMedicineRecord(value: unknown): value is Tata1mgMedicineRecord {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.sourceUrl === 'string' &&
    ['composition', 'manufacturer', 'brand', 'dosageForm', 'strength', 'prescriptionStatus'].every(
      (key) => value[key] === undefined || typeof value[key] === 'string'
    )
  );
}

function isOnlineMedicineData(value: unknown): value is OnlineMedicineData {
  if (!isRecord(value) || typeof value.name !== 'string') return false;
  if (!Array.isArray(value.rxNorm) || !isStringArray(value.sourceErrors)) return false;
  if (value.pharmacy !== undefined && !isPharmacyMedicineRecord(value.pharmacy)) return false;
  if (value.tata1mg !== undefined && !isTata1mgMedicineRecord(value.tata1mg)) return false;
  if (
    !value.rxNorm.every(
      (item) =>
        isRecord(item) &&
        typeof item.rxcui === 'string' &&
        typeof item.name === 'string' &&
        typeof item.tty === 'string'
    )
  ) {
    return false;
  }
  const label = value.label;
  if (label === undefined) return true;
  if (!isRecord(label)) return false;

  const labelKeys = [
    'active_ingredient',
    'indications_and_usage',
    'dosage_and_administration',
    'adverse_reactions',
    'contraindications',
    'warnings',
    'warnings_and_cautions',
    'precautions',
    'storage_and_handling',
  ];
  for (const key of labelKeys) {
    const field = label[key];
    if (field !== undefined && !isStringArray(field)) return false;
  }
  const openfda = label.openfda;
  if (openfda === undefined) return true;
  if (!isRecord(openfda)) return false;
  return ['brand_name', 'generic_name', 'manufacturer_name', 'product_type'].every(
    (key) => openfda[key] === undefined || isStringArray(openfda[key])
  );
}

function readCachedLookup(name: string): OnlineMedicineData | undefined {
  if (typeof localStorage === 'undefined') return undefined;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return undefined;
    const cached: unknown = parsed[normalizeName(name)];
    if (
      !isRecord(cached) ||
      typeof cached.savedAt !== 'number' ||
      Date.now() - cached.savedAt > CACHE_MAX_AGE_MS ||
      !isOnlineMedicineData(cached.data)
    ) {
      return undefined;
    }
    return cached.data;
  } catch (error) {
    console.warn('Could not read the local medicine lookup cache.', error);
    return undefined;
  }
}

function writeCachedLookup(data: OnlineMedicineData): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const cache = isRecord(parsed) ? parsed : {};
    cache[normalizeName(data.name)] = { savedAt: Date.now(), data };
    const entries = Object.entries(cache)
      .filter((entry): entry is [string, CachedLookup] => {
        const value = entry[1];
        return (
          isRecord(value) &&
          typeof value.savedAt === 'number' &&
          isOnlineMedicineData(value.data)
        );
      })
      .sort((left, right) => right[1].savedAt - left[1].savedAt)
      .slice(0, CACHE_MAX_ENTRIES);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch (error) {
    console.warn('Could not write the local medicine lookup cache.', error);
  }
}

async function fetchRxNorm(name: string): Promise<RxNormConcept[]> {
  const response = await fetch(`${RXNORM_API}?name=${encodeURIComponent(name)}`);
  if (!response.ok) throw new Error(`RxNorm lookup failed (${response.status}).`);
  const data = (await response.json()) as RxNormResponse;
  const concepts =
    data.drugGroup?.conceptGroup?.flatMap((group) => group.conceptProperties ?? []) ?? [];
  const searchName = normalizeName(name);
  return concepts
    .filter((concept) => {
      const conceptName = normalizeName(concept.name);
      const synonym = normalizeName(concept.synonym ?? '');
      return (
        conceptName === searchName ||
        conceptName.startsWith(searchName) ||
        synonym === searchName ||
        synonym.startsWith(searchName)
      );
    })
    .slice(0, 10);
}

async function fetchOpenFda(name: string): Promise<OpenFdaLabel | undefined> {
  const safeName = name.replace(/["\\]/g, '');
  const search = `openfda.brand_name.exact:"${safeName}" OR openfda.generic_name.exact:"${safeName}"`;
  const query = new URLSearchParams({ search, limit: '1' });
  const response = await fetch(`${OPENFDA_API}?${query.toString()}`);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`FDA label lookup failed (${response.status}).`);
  const data = (await response.json()) as OpenFdaResponse;
  return data.results?.[0];
}

async function fetchMedicineSources(
  name: string,
  includePharmEasy: boolean,
  includeTata1mg: boolean
): Promise<PharmacyLookupResponse | undefined> {
  if (!includePharmEasy && !includeTata1mg) return undefined;
  const endpoint = import.meta.env.VITE_MEDICINE_LOOKUP_API;
  if (!endpoint) return undefined;

  const url = new URL('/lookup', endpoint);
  url.searchParams.set('name', name);
  if (!includePharmEasy) url.searchParams.set('pharmeasy', 'false');
  if (!includeTata1mg) url.searchParams.set('tata1mg', 'false');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Medicine source lookup failed (${response.status}).`);

    const result: unknown = await response.json();
    if (!isPharmacyLookupResponse(result)) {
      throw new Error('The medicine source lookup returned an invalid response.');
    }
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function lookupOnlineMedicine(
  name: string,
  includePharmEasy = true,
  includeTata1mg = true
): Promise<OnlineMedicineData> {
  const safeName = name.trim().slice(0, 80);
  if (!safeName) throw new Error('A medicine name is required for online lookup.');
  const cached = readCachedLookup(safeName);
  if (cached) return cached;

  const workerConfigured =
    Boolean(import.meta.env.VITE_MEDICINE_LOOKUP_API) &&
    (includePharmEasy || includeTata1mg);
  const [sourceResult, rxNormResult, fdaResult] = await Promise.allSettled([
    fetchMedicineSources(safeName, includePharmEasy, includeTata1mg),
    fetchRxNorm(safeName),
    fetchOpenFda(safeName),
  ]);
  const sourceResponse = sourceResult.status === 'fulfilled' ? sourceResult.value : undefined;
  const pharmacy = sourceResponse?.product ?? undefined;
  const tata1mg = sourceResponse?.tata1mg ?? undefined;
  const rxNorm = rxNormResult.status === 'fulfilled' ? rxNormResult.value : [];
  const label = fdaResult.status === 'fulfilled' ? fdaResult.value : undefined;

  if (
    rxNormResult.status === 'rejected' &&
    fdaResult.status === 'rejected' &&
    (!workerConfigured || sourceResult.status === 'rejected')
  ) {
    throw new Error('Online medicine sources could not be reached.');
  }

  const sourceErrors: string[] = [];
  if (sourceResult.status === 'rejected') {
    sourceErrors.push(getErrorMessage(sourceResult.reason));
  } else {
    sourceErrors.push(...(sourceResponse?.sourceErrors ?? []));
  }
  if (rxNormResult.status === 'rejected') {
    sourceErrors.push(getErrorMessage(rxNormResult.reason));
  }
  if (fdaResult.status === 'rejected') {
    sourceErrors.push(getErrorMessage(fdaResult.reason));
  }

  const result = { name: safeName, rxNorm, label, pharmacy, tata1mg, sourceErrors };
  if (sourceErrors.length === 0 && (rxNorm.length > 0 || label || pharmacy || tata1mg)) {
    writeCachedLookup(result);
  }
  return result;
}
