import { env } from 'onnxruntime-web';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import Ocr from '@gutenye/ocr-browser';
import { createOcrImageVariants } from './imageService';

const MAX_IMAGE_SIDE = 1800;

let ocrPromise: ReturnType<typeof Ocr.create> | undefined;

function getOcr() {
  if (!ocrPromise) {
    env.wasm.wasmPaths = { wasm: wasmUrl };
    env.wasm.numThreads = 1;
    const modelBase = new URL(`${import.meta.env.BASE_URL}ocr-models/`, window.location.href).href;
    ocrPromise = Ocr.create({
      models: {
        detectionPath: `${modelBase}ch_PP-OCRv4_det_infer.onnx`,
        recognitionPath: `${modelBase}ch_PP-OCRv4_rec_infer.onnx`,
        dictionaryPath: `${modelBase}ppocr_keys_v1.txt`,
      },
    }).catch((error: unknown) => {
      ocrPromise = undefined;
      throw error;
    });
  }
  return ocrPromise;
}

async function toImageData(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Image processing is unavailable in this browser.');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export async function recognizeWithPaddle(
  image: Blob,
  onProgress?: (percent: number) => void
) {
  const variants = await createOcrImageVariants(image, MAX_IMAGE_SIDE, false);
  const ocr = await getOcr();
  onProgress?.(5);
  let completed = 0;
  const imageVariants = [
    variants.original,
    variants.focused,
    variants.enhanced,
    variants.denoised,
    variants.sharpened,
  ];
  const outputs = await Promise.all(
    imageVariants.map(async (variant) => {
      const pixels = await toImageData(variant);
      const output = await ocr.detect({
        data: pixels.data,
        width: pixels.width,
        height: pixels.height,
      });
      completed += 1;
      onProgress?.(5 + Math.round((completed / imageVariants.length) * 95));
      return output;
    })
  );

  const candidates = outputs
    .map(({ texts }) => {
      const lines = texts
        .filter(({ text }) => text.trim().length > 0)
        .sort((left, right) => (left.box?.[0]?.[1] ?? 0) - (right.box?.[0]?.[1] ?? 0));
      return {
        text: lines.map(({ text }) => text.trim()).join('\n'),
        confidence: lines.length
          ? Math.round((lines.reduce((sum, line) => sum + line.mean, 0) / lines.length) * 100)
          : 0,
      };
    })
    .filter(({ text }) => text.length > 0)
    .sort((left, right) => right.confidence - left.confidence);

  const unique = [...new Set(candidates.map(({ text }) => text))];
  return {
    text: candidates[0]?.text ?? '',
    confidence: candidates[0]?.confidence ?? 0,
    alternatives: unique.slice(1, 4),
  };
}
