/**
 * Decodes browser image formats with a fallback for browsers that do not
 * support createImageBitmap (including some HEIC handling paths).
 */
async function decodeImage(source: Blob): Promise<{
  width: number;
  height: number;
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void;
  close: () => void;
}> {
  try {
    const bitmap = await createImageBitmap(source);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (context, width, height) => context.drawImage(bitmap, 0, 0, width, height),
      close: () => bitmap.close(),
    };
  } catch {
    const url = URL.createObjectURL(source);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('The photo format could not be decoded.'));
        element.src = url;
      });
      return {
        width: image.naturalWidth,
        height: image.naturalHeight,
        draw: (context, width, height) => context.drawImage(image, 0, 0, width, height),
        close: () => URL.revokeObjectURL(url),
      };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
}

/**
 * Shrinks an image so its longest side is at most `maxSide` pixels.
 * Returns the original blob if it is already small enough, or if the browser
 * cannot decode the format (e.g. HEIC) so callers can still try to use it.
 */
export async function resizeImage(source: Blob, maxSide: number): Promise<Blob> {
  try {
    const image = await decodeImage(source);
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    if (scale === 1) {
      image.close();
      return source;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    image.draw(context, canvas.width, canvas.height);
    image.close();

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
): Promise<{ original: Blob; enhanced: Blob; threshold: Blob }> {
  const decoded = await decodeImage(source);
  const scale = Math.min(1.5, maxSide / Math.max(decoded.width, decoded.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(decoded.width * scale));
  canvas.height = Math.max(1, Math.round(decoded.height * scale));

  let context: CanvasRenderingContext2D | null = null;
  try {
    context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable in this browser.');
    decoded.draw(context, canvas.width, canvas.height);
  } finally {
    decoded.close();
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

  for (let index = 0; index < image.data.length; index += 4) {
    const gray = Math.round(
      image.data[index] * 0.299 +
      image.data[index + 1] * 0.587 +
      image.data[index + 2] * 0.114
    );
    const value = gray >= 170 ? 255 : 0;
    image.data[index] = value;
    image.data[index + 1] = value;
    image.data[index + 2] = value;
  }
  context.putImageData(image, 0, 0);
  const threshold = await canvasToBlob(canvas, 'image/png', 1);
  return { original, enhanced, threshold };
}
