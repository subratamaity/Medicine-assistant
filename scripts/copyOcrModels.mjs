import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceDirectory = path.join(projectRoot, 'node_modules', '@gutenye', 'ocr-models', 'assets');
const targetDirectory = path.join(projectRoot, 'public', 'ocr-models');
const modelFiles = [
  'ch_PP-OCRv4_det_infer.onnx',
  'ch_PP-OCRv4_rec_infer.onnx',
  'ppocr_keys_v1.txt',
];

await mkdir(targetDirectory, { recursive: true });
await Promise.all(
  modelFiles.map((file) => copyFile(path.join(sourceDirectory, file), path.join(targetDirectory, file)))
);
