import { medicineCatalogue } from '../data/medicineCatalogue';
import type {
  Medicine,
  MedicineMatch,
  MatchConfidence,
  StrengthStatus,
} from '../types/medicine';

const MIN_TOKEN_LENGTH = 4;
/** Allows for one or two OCR slips (e.g. "Paracetmol") but not for different drugs. */
const FUZZY_THRESHOLD = 0.85;

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      prev[j] = Math.min(
        prev[j] + 1,
        prev[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      diagonal = temp;
    }
  }
  return prev[b.length];
}

function similarity(a: string, b: string): number {
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/** Whole-word tokens only, so "levocetirizine" never matches "cetirizine". */
function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+/g)?.filter((t) => t.length >= MIN_TOKEN_LENGTH) ?? [];
}

function normalizeName(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/([a-z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-z])/g, '$1 $2')
      .match(/[a-z0-9]+/g)
      ?.join(' ') ?? ''
  );
}

function containsName(text: string, name: string): boolean {
  const normalizedText = ` ${normalizeName(text)} `;
  const normalizedName = ` ${normalizeName(name)} `;
  return normalizedText.includes(normalizedName);
}

export function detectStrengths(text: string): { value: number; unit: string }[] {
  const found: { value: number; unit: string }[] = [];
  for (const m of text.toLowerCase().matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg)/g)) {
    found.push({ value: parseFloat(m[1]), unit: m[2] });
  }
  return found;
}

function nameScore(tokens: string[], text: string, medicine: Medicine): number {
  const names = [medicine.name, ...(medicine.aliases ?? [])];
  let best = 0;

  for (const name of names) {
    const nameParts = normalizeName(name).split(' ');
    if (nameParts.length > 1) {
      if (containsName(text, name)) best = 1;
      continue;
    }

    for (const token of tokens) {
      best = Math.max(best, token === nameParts[0] ? 1 : similarity(token, nameParts[0]));
    }
  }
  return best;
}

function classify(score: number, strength: StrengthStatus): MatchConfidence | null {
  if (score === 1) {
    if (strength === 'match') return 'high';
    return strength === 'unknown' ? 'medium' : 'low';
  }
  return score >= FUZZY_THRESHOLD ? 'low' : null;
}

const ORDER: Record<MatchConfidence, number> = { high: 0, medium: 1, low: 2 };

/**
 * Finds possible catalogue matches for OCR text. A match is only ever a
 * *possible* identification that the user must verify on the pack.
 */
export function findMatches(text: string): MedicineMatch[] {
  const tokens = tokenize(text);
  const strengths = detectStrengths(text);
  const matches: (MedicineMatch & { score: number })[] = [];

  for (const medicine of medicineCatalogue) {
    if (medicine.excludedAliases?.some((alias) => containsName(text, alias))) continue;

    const score = nameScore(tokens, text, medicine);
    if (score < FUZZY_THRESHOLD) continue;

    const sameUnit = strengths.filter((s) => s.unit === medicine.strengthUnit);
    let strengthStatus: StrengthStatus = 'unknown';
    if (strengths.length > 0) {
      strengthStatus = sameUnit.some((s) => s.value === medicine.strengthValue)
        ? 'match'
        : 'different';
    }

    const confidence = classify(score, strengthStatus);
    if (!confidence) continue;

    matches.push({
      medicine,
      confidence,
      strengthStatus,
      detectedStrengths: strengths.map((s) => `${s.value} ${s.unit}`),
      score,
    });
  }

  return matches
    .sort((a, b) => ORDER[a.confidence] - ORDER[b.confidence] || b.score - a.score)
    .slice(0, 3)
    .map(({ score: _score, ...match }) => match);
}
