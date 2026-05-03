/**
 * Frontend DTOs aligned with backend ATS API responses (ISO date strings over JSON).
 */

export type CandidateStatus = 'PENDING' | 'REVIEWED' | 'REJECTED' | 'HIRED';

export interface EducationResponse {
  id: string;
  candidateId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExperienceResponse {
  id: string;
  candidateId: string;
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate: string | null;
  description: string | null;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateResponse {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
  cvFilePath: string | null;
  status: CandidateStatus;
  education: EducationResponse[];
  experience: ExperienceResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ApiSuccessEnvelope<T> {
  status: 'success';
  data: T;
  error: null;
}

export interface ApiErrorEnvelope {
  status: 'error';
  error: string;
  code: string;
  details?: ValidationIssue[];
}
