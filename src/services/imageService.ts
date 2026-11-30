/**
 * Shrinks an image so its longest side is at most `maxSide` pixels.
 * Returns the original blob if it is already small enough, or if the browser
 * cannot decode the format (e.g. HEIC) so callers can still try to use it.
 */
export async function resizeImage(source: Blob, maxSide: number): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(source);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) {
      bitmap.close();
      return source;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Image conversion failed'))),
        'image/jpeg',
        0.9
      );
    });
  } catch {
    return source;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image conversion failed'))),
      type,
      quality
    );
  });
}

function findPercentile(histogram: Uint32Array, target: number): number {
  let count = 0;
  for (let value = 0; value < histogram.length; value += 1) {
    count += histogram[value];
    if (count >= target) return value;
  }
  return histogram.length - 1;
}

export async function createOcrImageVariants(
  source: Blob,
  maxSide: number
): Promise<{ original: Blob; enhanced: Blob }> {
  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1.5, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  let context: CanvasRenderingContext2D | null = null;
  try {
    context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }

  if (!context) throw new Error('Image processing is unavailable in this browser.');
  const original = await canvasToBlob(canvas, 'image/jpeg', 0.95);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const histogram = new Uint32Array(256);

  for (let index = 0; index < data.length; index += 4) {
    const gray = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
    histogram[gray] += 1;
  }

  const pixelCount = canvas.width * canvas.height;
  const low = findPercentile(histogram, Math.max(1, Math.floor(pixelCount * 0.02)));
  const high = findPercentile(histogram, Math.max(1, Math.floor(pixelCount * 0.98)));
  const stretchContrast = high - low >= 16;
  const contrastScale = stretchContrast ? 255 / (high - low) : 1;

  for (let index = 0; index < data.length; index += 4) {
    const gray = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
    const value = stretchContrast
      ? Math.max(0, Math.min(255, Math.round((gray - low) * contrastScale)))
      : gray;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
  }

  context.putImageData(image, 0, 0);
  const enhanced = await canvasToBlob(canvas, 'image/jpeg', 0.95);
  return { original, enhanced };
}
