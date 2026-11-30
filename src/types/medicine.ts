import type { Language } from '../i18n/i18nService';

export type LocalizedText = Record<Language, string>;

export interface Medicine {
  id: string;
  /** Generic name as printed on packs (English). */
  name: string;
  nameLocal: LocalizedText;
  /** Extra spellings to match against OCR text. */
  aliases?: string[];
  /** Brand variants that must not be matched to this medicine. */
  excludedAliases?: string[];
  strengthValue: number;
  strengthUnit: 'mg' | 'mcg';
  /** Only fill in when verified; the demo catalogue leaves it empty. */
  manufacturer?: string;
  uses: LocalizedText;
  safety: Record<Language, string[]>;
}

export type StrengthStatus = 'match' | 'different' | 'unknown';
export type MatchConfidence = 'high' | 'medium' | 'low';

export interface MedicineMatch {
  medicine: Medicine;
  confidence: MatchConfidence;
  strengthStatus: StrengthStatus;
  /** Strengths read from the scanned text, e.g. ["650 mg"]. */
  detectedStrengths: string[];
}
