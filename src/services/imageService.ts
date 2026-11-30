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

function filterGrayCanvas(
  source: HTMLCanvasElement,
  mode: 'denoise' | 'sharpen'
): HTMLCanvasElement {
  const sourceContext = source.getContext('2d');
  if (!sourceContext) throw new Error('Image processing is unavailable in this browser.');
  const image = sourceContext.getImageData(0, 0, source.width, source.height);
  const input = image.data;
  const output = new Uint8ClampedArray(input);

  for (let y = 1; y < source.height - 1; y += 1) {
    for (let x = 1; x < source.width - 1; x += 1) {
      const index = (y * source.width + x) * 4;
      let sum = 0;
      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          sum += input[((y + offsetY) * source.width + x + offsetX) * 4];
        }
      }
      const center = input[index];
      const neighborhood = sum / 9;
      const value =
        mode === 'denoise'
          ? Math.abs(center - neighborhood) < 24
            ? neighborhood
            : center
          : center + (center - neighborhood) * 1.25;
      output[index] = value;
      output[index + 1] = value;
      output[index + 2] = value;
    }
  }

  const filtered = document.createElement('canvas');
  filtered.width = source.width;
  filtered.height = source.height;
  const context = filtered.getContext('2d');
  if (!context) throw new Error('Image processing is unavailable in this browser.');
  image.data.set(output);
  context.putImageData(image, 0, 0);
  return filtered;
}

function findPercentile(histogram: Uint32Array, target: number): number {
  let count = 0;
  for (let value = 0; value < histogram.length; value += 1) {
    count += histogram[value];
    if (count >= target) return value;
  }
  return histogram.length - 1;
}

function findContentBounds(
  context: CanvasRenderingContext2D,
  width: number,
  height: number
): { x: number; y: number; width: number; height: number } {
  const { data } = context.getImageData(0, 0, width, height);
  const step = Math.max(1, Math.floor(Math.min(width, height) / 500));
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;
  let samples = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const index = (y * width + x) * 4;
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const brightness = (red + green + blue) / 3;
      const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);
      if (brightness < 242 || saturation > 18) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
        samples += 1;
      }
    }
  }

  const area = (right - left) * (bottom - top);
  if (samples < 20 || area < width * height * 0.04 || area > width * height * 0.96) {
    return { x: 0, y: 0, width, height };
  }

  const margin = Math.round(Math.min(width, height) * 0.04);
  left = Math.max(0, left - margin);
  top = Math.max(0, top - margin);
  right = Math.min(width - 1, right + margin);
  bottom = Math.min(height - 1, bottom + margin);
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

async function rotateImage(source: Blob, degrees: number): Promise<Blob> {
  const bitmap = await createImageBitmap(source);
  const swapsDimensions = degrees === 90 || degrees === 270;
  const canvas = document.createElement('canvas');
  canvas.width = swapsDimensions ? bitmap.height : bitmap.width;
  canvas.height = swapsDimensions ? bitmap.width : bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Image processing is unavailable in this browser.');
  }
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  bitmap.close();
  return canvasToBlob(canvas, 'image/jpeg', 0.95);
}

async function createOcrTiles(
  canvas: HTMLCanvasElement,
  rows: number,
  columns: number,
  maxSide: number
): Promise<Blob[]> {
  const tileWidth = Math.ceil(canvas.width / columns);
  const tileHeight = Math.ceil(canvas.height / rows);
  const overlapX = Math.round(tileWidth * 0.18);
  const overlapY = Math.round(tileHeight * 0.18);
  const tiles: Blob[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = Math.max(0, column * tileWidth - overlapX);
      const y = Math.max(0, row * tileHeight - overlapY);
      const right = Math.min(canvas.width, (column + 1) * tileWidth + overlapX);
      const bottom = Math.min(canvas.height, (row + 1) * tileHeight + overlapY);
      const sourceWidth = right - x;
      const sourceHeight = bottom - y;
      const scale = Math.min(2, maxSide / Math.max(sourceWidth, sourceHeight));
      const tile = document.createElement('canvas');
      tile.width = Math.max(1, Math.round(sourceWidth * scale));
      tile.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = tile.getContext('2d');
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.drawImage(canvas, x, y, sourceWidth, sourceHeight, 0, 0, tile.width, tile.height);
      tiles.push(await canvasToBlob(tile, 'image/jpeg', 0.95));
    }
  }
  return tiles;
}

export async function createOcrImageVariants(
  source: Blob,
  maxSide: number,
  includeSearchVariants = true
): Promise<{
  original: Blob;
  focused: Blob;
  enhanced: Blob;
  denoised: Blob;
  sharpened: Blob;
  rotated: Blob[];
  tiles: Blob[];
}> {
  const decoded = await decodeImage(source);
  const scale = Math.min(2.25, maxSide / Math.max(decoded.width, decoded.height));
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
  const bounds = findContentBounds(context, canvas.width, canvas.height);
  const focusCanvas = document.createElement('canvas');
  focusCanvas.width = bounds.width;
  focusCanvas.height = bounds.height;
  const focusContext = focusCanvas.getContext('2d');
  if (!focusContext) throw new Error('Image processing is unavailable in this browser.');
  focusContext.drawImage(
    canvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height
  );
  const focused = await canvasToBlob(focusCanvas, 'image/jpeg', 0.95);

  const workingCanvas = document.createElement('canvas');
  workingCanvas.width = bounds.width;
  workingCanvas.height = bounds.height;
  const workingContext = workingCanvas.getContext('2d');
  if (!workingContext) throw new Error('Image processing is unavailable in this browser.');
  workingContext.drawImage(focusCanvas, 0, 0);
  const image = workingContext.getImageData(0, 0, bounds.width, bounds.height);
  const { data } = image;
  const histogram = new Uint32Array(256);

  for (let index = 0; index < data.length; index += 4) {
    const gray = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
    histogram[gray] += 1;
  }

  const pixelCount = bounds.width * bounds.height;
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

  workingContext.putImageData(image, 0, 0);
  const enhanced = await canvasToBlob(workingCanvas, 'image/jpeg', 0.95);
  const denoised = await canvasToBlob(
    filterGrayCanvas(workingCanvas, 'denoise'),
    'image/jpeg',
    0.95
  );
  const sharpened = await canvasToBlob(
    filterGrayCanvas(workingCanvas, 'sharpen'),
    'image/jpeg',
    0.95
  );

  const rotated = includeSearchVariants
    ? await Promise.all([90, 270].map((degrees) => rotateImage(focused, degrees)))
    : [];
  const tiles = includeSearchVariants ? await createOcrTiles(focusCanvas, 3, 1, maxSide) : [];
  return { original, focused, enhanced, denoised, sharpened, rotated, tiles };
}
