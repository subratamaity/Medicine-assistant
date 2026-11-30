import { createWorker, PSM } from 'tesseract.js';
import { createOcrImageVariants } from './imageService';

const MAX_IMAGE_SIDE = 2400;

export interface OcrResult {
  text: string;
  confidence: number;
}

/**
 * Runs OCR fully in the browser (no server, no paid API).
 * The Tesseract worker, core and English language data are served from
 * /tesseract (see public/tesseract), so no CDN or internet is needed.
 */
export async function recognizeText(
  image: Blob,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  const variants = await createOcrImageVariants(image, MAX_IMAGE_SIDE);
  // The worker is started from a blob URL, so it needs absolute URLs.
  const base = new URL(`${import.meta.env.BASE_URL}tesseract`, window.location.href).href;
  let pass = 0;

  const worker = await createWorker('eng', 1, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    logger: (m) => {
      if (m.status === 'recognizing text') {
        onProgress?.(Math.round(((pass + m.progress) / 3) * 100));
      }
    },
  });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    const standard = await worker.recognize(variants.original);
    pass = 1;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const enhanced = await worker.recognize(variants.enhanced);
    pass = 2;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const threshold = await worker.recognize(variants.threshold);

    const candidates = [standard.data, enhanced.data, threshold.data]
      .map(({ text, confidence }) => ({ text: text.trim(), confidence }))
      .filter(({ text }) => text.length > 0);
    const best = candidates
      .sort((left, right) => {
        const textScore = (text: string) => {
          const cleaned = text.replace(/[^A-Za-z0-9\u0900-\u097F\u0980-\u09FF]/g, '');
          const alphanumericRatio = cleaned.length / Math.max(text.length, 1);
          const symbolPenalty = (text.match(/[^A-Za-z0-9\s.,%+\-/]/g)?.length ?? 0) * 2;
          return cleaned.length * 0.5 + alphanumericRatio * 25 - symbolPenalty;
        };
        const leftScore = left.confidence + textScore(left.text);
        const rightScore = right.confidence + textScore(right.text);
        return rightScore - leftScore;
      })[0];

    return { text: best?.text ?? '', confidence: best?.confidence ?? 0 };
  } finally {
    await worker.terminate();
  }
}
