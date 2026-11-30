import { medicineCatalogue } from '../data/medicineCatalogue';
import { findMatches } from './medicineService';

export interface MedicineNameCandidate {
  name: string;
  kind: 'brand' | 'ingredient' | 'combination';
  score: number;
  pharmacyLookup?: boolean;
}

const KNOWN_BRANDS: Array<{
  name: string;
  aliases: string[];
  pharmacyLookup?: boolean;
}> = [
  { name: 'PAN-D', aliases: ['PAN-D', 'PAN D', 'PAND'] },
  {
    name: 'Folcovit Distab',
    aliases: ['FOLCOVIT DISTAB', 'FOLCOVITDISTAB', 'FOLCOVIT'],
    pharmacyLookup: false,
  },
  { name: 'DOLO 650', aliases: ['DOLO 650', 'DOLO650', 'DOLO-650'] },
  { name: 'AZITHRAL 500', aliases: ['AZITHRAL 500', 'AZITHRAL500'] },
  { name: 'AUGMENTIN 625', aliases: ['AUGMENTIN 625', 'AUGMENTIN625'] },
  { name: 'ZINCOVIT', aliases: ['ZINCOVIT'] },
  { name: 'SHELCAL 500', aliases: ['SHELCAL 500', 'SHELCAL500'] },
  { name: 'MONTAIR LC', aliases: ['MONTAIR LC', 'MONTAIRLC'] },
  { name: 'MONTAIR', aliases: ['MONTAIR'] },
];

const INGREDIENTS = [
  ...medicineCatalogue.map(({ name }) => name),
  'Pantoprazole',
  'Domperidone',
  'Azithromycin',
  'Amoxicillin',
  'Clavulanic Acid',
  'Zinc',
  'Calcium',
  'Cholecalciferol',
];

function normalize(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function similarity(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const old = previous[column];
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (left[row - 1] === right[column - 1] ? 0 : 1)
      );
      diagonal = old;
    }
  }
  return 1 - previous[right.length] / Math.max(left.length, right.length);
}

function bestFragmentScore(tokens: string[], target: string): number {
  const normalizedTarget = normalize(target);
  const segments = [...tokens];
  for (let size = 2; size <= 3; size += 1) {
    for (let start = 0; start + size <= tokens.length; start += 1) {
      segments.push(tokens.slice(start, start + size).join(''));
    }
  }
  let best = 0;
  for (const token of segments) {
    const minLength = Math.max(4, normalizedTarget.length - 2);
    const maxLength = normalizedTarget.length + 2;
    for (let length = minLength; length <= maxLength; length += 1) {
      for (let start = 0; start + length <= token.length; start += 1) {
        best = Math.max(
          best,
          similarity(token.slice(start, start + length), normalizedTarget)
        );
      }
    }
  }
  return best;
}

export function extractMedicineCandidates(ocrTexts: string[]): MedicineNameCandidate[] {
  const combinedText = ocrTexts.join('\n');
  const tokens = combinedText.toUpperCase().match(/[A-Z0-9]+/g) ?? [];
  const candidates = new Map<string, MedicineNameCandidate>();

  for (const brand of KNOWN_BRANDS) {
    const score = Math.max(
      ...brand.aliases.map((alias) => bestFragmentScore(tokens, alias))
    );
    if (score >= 0.78) {
      candidates.set(brand.name, {
        name: brand.name,
        kind: 'brand',
        score,
        pharmacyLookup: brand.pharmacyLookup,
      });
    }
  }

  const ingredientCandidates: MedicineNameCandidate[] = [];
  for (const ingredient of new Set(INGREDIENTS)) {
    const score = bestFragmentScore(tokens, ingredient);
    if (score >= 0.8) {
      const candidate = { name: ingredient, kind: 'ingredient' as const, score };
      ingredientCandidates.push(candidate);
      candidates.set(ingredient, candidate);
    }
  }

  if (ingredientCandidates.length > 1) {
    const ingredients = ingredientCandidates
      .slice(0, 3);
    const combination = ingredients.map(({ name }) => name).join(' + ');
    candidates.set(combination, {
      name: combination,
      kind: 'combination',
      score: Math.min(...ingredients.map(({ score }) => score)),
    });
  }

  const localMatch = findMatches(combinedText).find(
    ({ confidence }) => confidence === 'high' || confidence === 'medium'
  );
  const hasBrandCandidate = [...candidates.values()].some(({ kind }) => kind === 'brand');
  if (localMatch && !hasBrandCandidate && !candidates.has(localMatch.medicine.name)) {
    candidates.set(localMatch.medicine.name, {
      name: localMatch.medicine.name,
      kind: 'ingredient',
      score: 0.85,
    });
  }

  const priority = { brand: 0, combination: 1, ingredient: 2 };
  return [...candidates.values()].sort(
    (left, right) =>
      priority[left.kind] - priority[right.kind] || right.score - left.score
  );
}

export function extractMedicineName(ocrTexts: string[]): string | null {
  return extractMedicineCandidates(ocrTexts)[0]?.name ?? null;
}
