import fs from 'fs';
import path from 'path';
import multer, { MulterError } from 'multer';
import { randomUUID } from 'crypto';

const MAX_CV_BYTES = 5 * 1024 * 1024;
export const CV_FIELD_NAME = 'cv';

const STRICT_CV_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function allowedCvExtension(ext: string): boolean {
  return ext === '.pdf' || ext === '.docx';
}

function cvMimeOk(mimetype: string, ext: string): boolean {
  if (STRICT_CV_MIME.has(mimetype)) return true;
  /** Some clients send octet-stream; extension is still enforced */
  return mimetype === 'application/octet-stream' && allowedCvExtension(ext);
}

export function getCvUploadDirectory(): string {
  return process.env.UPLOAD_DIR ?? path.join(process.cwd(), 'uploads', 'cvs');
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = getCvUploadDirectory();
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

export const INVALID_CV_TYPE_MESSAGE = 'INVALID_CV_TYPE';

export const candidateCvUpload = multer({
  storage,
  limits: { fileSize: MAX_CV_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedCvExtension(ext) || !cvMimeOk(file.mimetype, ext)) {
      cb(new Error(INVALID_CV_TYPE_MESSAGE));
      return;
    }
    cb(null, true);
  },
}).single(CV_FIELD_NAME);

export function isMulterFileTooLarge(err: unknown): boolean {
  return err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE';
}
