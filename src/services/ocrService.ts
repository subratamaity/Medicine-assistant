import { createWorker, PSM } from 'tesseract.js';
import { createOcrImageVariants } from './imageService';

const MAX_IMAGE_SIDE = 2400;

export interface OcrResult {
  text: string;
  confidence: number;
  alternatives: string[];
  fallbackUsed: boolean;
}

/**
 * Runs OCR fully in the browser (no server, no paid API).
 * The Tesseract worker, core and English language data are served from
 * /tesseract (see public/tesseract), so no CDN or internet is needed. It
 * checks the full image, a foreground crop, enhanced variants, and rotations.
 */
export async function recognizeText(
  image: Blob,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  let paddleResult: OcrResult | undefined;
  try {
    const { recognizeWithPaddle } = await import('./paddleOcrService');
    const result = await recognizeWithPaddle(image, (percent) =>
      onProgress?.(Math.round(percent * 0.3))
    );
    paddleResult = { ...result, fallbackUsed: false };
    if (result.text && result.confidence >= 50) {
      onProgress?.(100);
      return paddleResult;
    }
  } catch (error) {
    console.warn('Local PaddleOCR unavailable; trying the local Tesseract fallback.', error);
  }

  const fallback = await recognizeWithTesseract(
    image,
    onProgress
      ? (percent) => onProgress(30 + Math.round(percent * 0.7))
      : undefined
  );
  return {
    ...fallback,
    alternatives: [
      ...fallback.alternatives,
      ...(paddleResult?.text ? [paddleResult.text] : []),
    ].slice(0, 4),
  };
}

async function recognizeWithTesseract(
  image: Blob,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  const variants = await createOcrImageVariants(image, MAX_IMAGE_SIDE);
  // The worker is started from a blob URL, so it needs absolute URLs.
  const base = new URL(`${import.meta.env.BASE_URL}tesseract`, window.location.href).href;
  let pass = 0;
  const totalPasses = 10;

  const worker = await createWorker('eng', 1, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    logger: (m) => {
      if (m.status === 'recognizing text') {
        onProgress?.(Math.round(((pass + m.progress) / totalPasses) * 100));
      }
    },
  });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    const standard = await worker.recognize(variants.original);
    pass = 1;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const focused = await worker.recognize(variants.focused);
    pass = 2;
    const enhanced = await worker.recognize(variants.enhanced);
    pass = 3;
    const denoised = await worker.recognize(variants.denoised);
    pass = 4;
    const sharpened = await worker.recognize(variants.sharpened);
    pass = 5;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const rotated: typeof standard[] = [];
    for (const imageVariant of variants.rotated) {
      rotated.push(await worker.recognize(imageVariant));
      pass += 1;
    }
    const tiled: typeof standard[] = [];
    for (const imageVariant of variants.tiles) {
      tiled.push(await worker.recognize(imageVariant));
      pass += 1;
    }

    const results = [standard, focused, enhanced, denoised, sharpened, ...rotated, ...tiled];
    const candidates = results
      .map((result) => {
        const page = 'data' in result ? result.data : result;
        return { text: page.text.trim(), confidence: page.confidence };
      })
      .filter(({ text }) => text.length > 0);
    const normalizedWords = (text: string) =>
      text.toLowerCase().match(/[a-z]{3,}|\d+(?:\.\d+)?\s*(?:mg|mcg)?/g) ?? [];
    const textQuality = (text: string) => {
      const words = normalizedWords(text);
      const usefulCharacters = text.match(/[A-Za-z0-9]/g)?.length ?? 0;
      const symbolPenalty = (text.match(/[^A-Za-z0-9\s.,%+\-/]/g)?.length ?? 0) * 2;
      const shortTextPenalty = usefulCharacters < 4 ? 30 : 0;
      return Math.min(words.length, 15) * 2 + Math.min(usefulCharacters, 80) * 0.4 -
        symbolPenalty - shortTextPenalty;
    };
    const scored = candidates.map((candidate) => {
      const words = new Set(normalizedWords(candidate.text));
      const agreement = candidates.reduce((score, other) => {
        if (other === candidate) return score;
        const otherWords = new Set(normalizedWords(other.text));
        const commonWords = [...words].filter((word) => otherWords.has(word)).length;
        return score + commonWords;
      }, 0);
      return {
        ...candidate,
        score: candidate.confidence + textQuality(candidate.text) + agreement * 5,
      };
    });
    const uniqueCandidates = [...new Set(scored
      .sort((left, right) => right.score - left.score)
      .map(({ text }) => text))];
    const best = scored.sort((left, right) => right.score - left.score)[0];

    return {
      text: best?.text ?? '',
      confidence: best?.confidence ?? 0,
      alternatives: uniqueCandidates.slice(1, 4),
      fallbackUsed: true,
    };
  } finally {
    await worker.terminate();
  }
}
