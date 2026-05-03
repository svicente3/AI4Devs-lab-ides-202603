/**
 * TypeScript definitions for ATS (Applicant Tracking System).
 * Prisma models and enums are re-exported from `@prisma/client`; API payloads stay explicit DTOs.
 */

import type { CandidateStatus } from '@prisma/client';

// ============================================================================
// PRISMA RE-EXPORTS (single source of truth from schema)
// ============================================================================

export type { Candidate, Education, Experience } from '@prisma/client';
export { CandidateStatus } from '@prisma/client';

// ============================================================================
// CANDIDATE TYPES
// ============================================================================

/**
 * Field-level validation issue for 400 responses.
 */
export interface ValidationIssue {
  field: string;
  message: string;
}

/**
 * Candidate create payload — logical shape after parsing POST `/api/candidates`.
 * Transport: `multipart/form-data` with text fields; optional `education` / `experience` as JSON strings.
 * Optional CV file uses field name `cv` (handled separately by Multer, not part of this interface).
 */
export interface CandidateCreatePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  cvFilePath?: string;
  /** Optional nested rows created in the same transaction as the candidate */
  education?: EducationCreatePayload[];
  experience?: ExperienceCreatePayload[];
}

/**
 * Candidate update payload - used for PATCH /api/candidates/:id
 * All fields optional for partial updates
 */
export interface CandidateUpdatePayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  cvFilePath?: string;
  status?: CandidateStatus;
}

/**
 * Candidate response - returned from API
 * Complete candidate object with all fields and relations
 */
export interface CandidateResponse {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
  cvFilePath: string | null;
  status: CandidateStatus;
  education?: EducationResponse[];
  experience?: ExperienceResponse[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Candidate list item - simplified response for list endpoints
 */
export interface CandidateListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: CandidateStatus;
  createdAt: Date;
}

// ============================================================================
// EDUCATION TYPES
// ============================================================================

/**
 * Education create payload - used for POST /api/candidates/:id/education
 */
export interface EducationCreatePayload {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate?: Date;
  endDate?: Date;
  description?: string;
}

/**
 * Education update payload - used for PATCH /api/candidates/:id/education/:educationId
 */
export interface EducationUpdatePayload {
  institution?: string;
  degree?: string;
  fieldOfStudy?: string;
  startDate?: Date;
  endDate?: Date;
  description?: string;
}

/**
 * Education response - returned from API
 */
export interface EducationResponse {
  id: string;
  candidateId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: Date | null;
  endDate: Date | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// EXPERIENCE TYPES
// ============================================================================

/**
 * Experience create payload - used for POST /api/candidates/:id/experience
 */
export interface ExperienceCreatePayload {
  companyName: string;
  jobTitle: string;
  startDate: Date;
  endDate?: Date;
  description?: string;
  isCurrent?: boolean;
}

/**
 * Experience update payload - used for PATCH /api/candidates/:id/experience/:experienceId
 */
export interface ExperienceUpdatePayload {
  companyName?: string;
  jobTitle?: string;
  startDate?: Date;
  endDate?: Date;
  description?: string;
  isCurrent?: boolean;
}

/**
 * Experience response - returned from API
 */
export interface ExperienceResponse {
  id: string;
  candidateId: string;
  companyName: string;
  jobTitle: string;
  startDate: Date;
  endDate: Date | null;
  description: string | null;
  isCurrent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

/**
 * Success envelope per `.specify/memory/api-design.md`
 */
export interface ApiSuccessEnvelope<T> {
  status: 'success';
  data: T;
  error: null;
}

/**
 * Error envelope per `.specify/memory/api-design.md`
 */
export interface ApiErrorEnvelope {
  status: 'error';
  error: string;
  code: string;
  details?: ValidationIssue[];
}

/**
 * Standard API success response wrapper
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

/**
 * Standard API error response wrapper
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Paginated response wrapper for list endpoints
 */
export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}
