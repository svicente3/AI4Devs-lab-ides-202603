import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import express from 'express';
import dotenv from 'dotenv';

import candidatesRouter from './routes/candidates';
import {
  isMulterFileTooLarge,
  INVALID_CV_TYPE_MESSAGE,
} from './middleware/candidateCvUpload';

dotenv.config();

export const app = express();

const port = Number(process.env.PORT) || 3010;

app.get('/', (_req, res) => {
  res.send('Hola LTI!');
});

app.use(express.json());

app.use('/api/candidates', candidatesRouter);

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (isMulterFileTooLarge(err)) {
    const maybeFile = req.file;
    if (maybeFile?.path) {
      try {
        fs.unlinkSync(maybeFile.path);
      } catch {
        /* ignore */
      }
    }
    return res.status(413).json({
      status: 'error',
      code: 'PAYLOAD_TOO_LARGE',
      error: 'CV file must not exceed 5 MB.',
    });
  }

  if (err instanceof Error && err.message === INVALID_CV_TYPE_MESSAGE) {
    return res.status(400).json({
      status: 'error',
      code: 'VALIDATION_ERROR',
      error: 'CV must be a PDF (.pdf) or Word document (.docx).',
    });
  }

  console.error('[express] Unhandled error', err);
  return res.status(500).json({
    status: 'error',
    code: 'INTERNAL_ERROR',
    error: 'Something went wrong. Please try again later.',
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}
