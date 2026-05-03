import fs from 'fs/promises';
import path from 'path';
import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { candidateCvUpload } from '../middleware/candidateCvUpload';
import { parseAndValidateCandidateMultipart } from '../utils/candidateValidation';
import type {
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  CandidateResponse,
  EducationResponse,
  ExperienceResponse,
} from '../types';

const router = Router();

type CandidateWithRelations = Prisma.CandidateGetPayload<{
  include: { education: true; experience: true };
}>;

function cvStoredPath(absolutePath: string): string {
  const base = path.basename(absolutePath);
  return path.posix.join('uploads', 'cvs', base);
}

function mapEducationRow(e: CandidateWithRelations['education'][number]): EducationResponse {
  return {
    id: e.id,
    candidateId: e.candidateId,
    institution: e.institution,
    degree: e.degree,
    fieldOfStudy: e.fieldOfStudy,
    startDate: e.startDate,
    endDate: e.endDate,
    description: e.description,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

function mapExperienceRow(ex: CandidateWithRelations['experience'][number]): ExperienceResponse {
  return {
    id: ex.id,
    candidateId: ex.candidateId,
    companyName: ex.companyName,
    jobTitle: ex.jobTitle,
    startDate: ex.startDate,
    endDate: ex.endDate,
    description: ex.description,
    isCurrent: ex.isCurrent,
    createdAt: ex.createdAt,
    updatedAt: ex.updatedAt,
  };
}

function mapCandidateRowToResponse(row: CandidateWithRelations): CandidateResponse {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    address: row.address,
    cvFilePath: row.cvFilePath,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    education: row.education.map(mapEducationRow),
    experience: row.experience.map(mapExperienceRow),
  };
}

function prismaUniqueTargetsEmail(meta: unknown): boolean {
  if (!meta || typeof meta !== 'object') return false;
  const target = (meta as { target?: string | string[] }).target;
  if (Array.isArray(target)) return target.some((t) => t === 'email');
  return target === 'email';
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const candidates = await prisma.candidate.findMany({
      include: { education: true, experience: true },
      orderBy: { createdAt: 'desc' },
    });

    const envelope: ApiSuccessEnvelope<CandidateResponse[]> = {
      status: 'success',
      data: candidates.map(mapCandidateRowToResponse),
      error: null,
    };
    return res.status(200).json(envelope);
  } catch (err: unknown) {
    const ctorName =
      typeof err === 'object' && err !== null && 'constructor' in err
        ? (err as { constructor?: { name?: string } }).constructor?.name
        : undefined;
    const isPrismaInitFailure = ctorName === 'PrismaClientInitializationError';

    if (isPrismaInitFailure) {
      console.error('[GET /api/candidates] Database connection failed', err);
      const envelope: ApiErrorEnvelope = {
        status: 'error',
        code: 'SERVICE_UNAVAILABLE',
        error:
          'Cannot connect to the database. Verify DATABASE_URL matches your Postgres instance and that the server is running.',
      };
      return res.status(503).json(envelope);
    }

    console.error('[GET /api/candidates] Unexpected error', err);
    const envelope: ApiErrorEnvelope = {
      status: 'error',
      code: 'INTERNAL_ERROR',
      error: 'Something went wrong while fetching candidates. Please try again later.',
    };
    return res.status(500).json(envelope);
  }
});

router.post('/', candidateCvUpload, async (req: Request, res: Response) => {
  const body = req.body as Record<string, string | undefined>;

  try {
    const parsed = parseAndValidateCandidateMultipart(body);
    if (!parsed.ok) {
      if (req.file?.path) {
        await fs.unlink(req.file.path).catch(() => undefined);
      }
      const envelope: ApiErrorEnvelope = {
        status: 'error',
        code: 'VALIDATION_ERROR',
        error: parsed.issues.map((i) => `${i.field}: ${i.message}`).join('; '),
        details: parsed.issues,
      };
      return res.status(400).json(envelope);
    }

    const data = parsed.data;
    const cvFilePath = req.file ? cvStoredPath(req.file.path) : null;

    const row = await prisma.candidate.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone ?? null,
        address: data.address ?? null,
        cvFilePath,
        education: data.education?.length
          ? {
              create: data.education.map((e) => ({
                institution: e.institution,
                degree: e.degree,
                fieldOfStudy: e.fieldOfStudy,
                startDate: e.startDate ?? null,
                endDate: e.endDate ?? null,
                description: e.description ?? null,
              })),
            }
          : undefined,
        experience: data.experience?.length
          ? {
              create: data.experience.map((ex) => ({
                companyName: ex.companyName,
                jobTitle: ex.jobTitle,
                startDate: ex.startDate,
                endDate: ex.endDate ?? null,
                description: ex.description ?? null,
                isCurrent: ex.isCurrent ?? false,
              })),
            }
          : undefined,
      },
      include: { education: true, experience: true },
    });

    const envelope: ApiSuccessEnvelope<CandidateResponse> = {
      status: 'success',
      data: mapCandidateRowToResponse(row),
      error: null,
    };
    return res.status(201).json(envelope);
  } catch (err: unknown) {
    if (req.file?.path) {
      await fs.unlink(req.file.path).catch(() => undefined);
    }

    const ctorName =
      typeof err === 'object' && err !== null && 'constructor' in err
        ? (err as { constructor?: { name?: string } }).constructor?.name
        : undefined;
    const isPrismaInitFailure = ctorName === 'PrismaClientInitializationError';

    if (isPrismaInitFailure) {
      console.error('[POST /api/candidates] Database connection failed', err);
      const envelope: ApiErrorEnvelope = {
        status: 'error',
        code: 'SERVICE_UNAVAILABLE',
        error:
          'Cannot connect to the database. Verify DATABASE_URL matches your Postgres instance (see docker-compose) and that the server is running.',
      };
      return res.status(503).json(envelope);
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2021') {
      console.error('[POST /api/candidates] Missing database tables', err);
      const envelope: ApiErrorEnvelope = {
        status: 'error',
        code: 'SERVICE_UNAVAILABLE',
        error:
          'Database tables are missing. From the backend folder run: npx prisma migrate deploy',
      };
      return res.status(503).json(envelope);
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const envelope: ApiErrorEnvelope = prismaUniqueTargetsEmail(err.meta)
        ? {
            status: 'error',
            code: 'CONFLICT',
            error: 'A candidate with this email already exists.',
          }
        : {
            status: 'error',
            code: 'CONFLICT',
            error: 'This operation conflicts with an existing record.',
          };
      return res.status(409).json(envelope);
    }

    console.error('[POST /api/candidates] Unexpected error', err);
    const envelope: ApiErrorEnvelope = {
      status: 'error',
      code: 'INTERNAL_ERROR',
      error: 'Something went wrong while saving the candidate. Please try again later.',
    };
    return res.status(500).json(envelope);
  }
});

export default router;
