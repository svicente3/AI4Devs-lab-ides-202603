import type { ApiErrorEnvelope, ApiSuccessEnvelope, CandidateResponse } from '../types';

export class CandidatesApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: { field: string; message: string }[],
  ) {
    super(message);
    this.name = 'CandidatesApiError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Base URL for `/api` routes.
 * Default relative `/api` uses CRA `package.json` → `"proxy": "http://localhost:3010"` in development.
 */
export function getCandidatesCreateUrl(): string {
  const base = process.env.REACT_APP_API_URL?.trim();
  if (base) {
    return `${base.replace(/\/$/, '')}/candidates`;
  }
  return '/api/candidates';
}

export async function createCandidate(formData: FormData): Promise<CandidateResponse> {
  const url = getCandidatesCreateUrl();
  const res = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const parsed = body as Partial<ApiErrorEnvelope> | null;
    const message =
      parsed?.error && typeof parsed.error === 'string'
        ? parsed.error
        : `Request failed (${res.status})`;
    throw new CandidatesApiError(message, res.status, parsed?.code, parsed?.details);
  }

  const success = body as ApiSuccessEnvelope<CandidateResponse>;
  if (success.status !== 'success' || !success.data) {
    throw new CandidatesApiError('Unexpected response from server', res.status, 'INTERNAL_ERROR');
  }

  return success.data;
}
