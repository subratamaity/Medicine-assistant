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
        onProgress?.(Math.round(((pass + m.progress) / 2) * 100));
      }
    },
  });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    const standard = await worker.recognize(variants.original);
    pass = 1;
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const enhanced = await worker.recognize(variants.enhanced);

    const best = [standard.data, enhanced.data]
      .map(({ text, confidence }) => ({ text: text.trim(), confidence }))
      .filter(({ text }) => text.length > 0)
      .sort((left, right) => right.confidence - left.confidence)[0];

    return { text: best?.text ?? '', confidence: best?.confidence ?? 0 };
  } finally {
    await worker.terminate();
  }
}
