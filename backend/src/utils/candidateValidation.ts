import type {
  CandidateCreatePayload,
  EducationCreatePayload,
  ExperienceCreatePayload,
  ValidationIssue,
} from '../types';

const EMAIL_MAX = 255;
const NAME_MAX = 100;
const PHONE_MAX = 20;
/** Practical RFC 5322–oriented pattern for MVP API validation */
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function trimOrEmpty(v: unknown): string {
  if (v === undefined || v === null) return '';
  return String(v).trim();
}

export function isValidEmailFormat(email: string): boolean {
  if (!email || email.length > EMAIL_MAX) return false;
  return EMAIL_REGEX.test(email);
}

/** Optional phone: E.164-ish digit length after stripping separators */
export function isValidPhoneFormat(phone: string): boolean {
  if (!phone) return false;
  const trimmed = phone.trim();
  if (trimmed.length === 0 || trimmed.length > PHONE_MAX) return false;
  if (!/^[\d\s\-+().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function parseRequiredIsoDate(value: unknown, fieldLabel: string): Date | ValidationIssue {
  if (value === undefined || value === null || value === '') {
    return { field: fieldLabel, message: `${fieldLabel} is required` };
  }
  return parseIsoDateValue(value, fieldLabel);
}

function parseIsoDateValue(value: unknown, fieldLabel: string): Date | ValidationIssue {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    return { field: fieldLabel, message: `${fieldLabel} must be a string or Date` };
  }
  const raw = value instanceof Date ? value.toISOString() : String(value).trim();
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    return { field: fieldLabel, message: `${fieldLabel} must be a valid ISO date` };
  }
  return d;
}

function optionalIsoDate(
  value: unknown,
  fieldLabel: string,
): { ok: true; date?: Date } | { ok: false; issue: ValidationIssue } {
  if (value === undefined || value === null || value === '') {
    return { ok: true };
  }
  const parsed = parseIsoDateValue(value, fieldLabel);
  if (parsed instanceof Date) {
    return { ok: true, date: parsed };
  }
  return { ok: false, issue: parsed };
}

export function parseJsonArrayField(
  raw: string | undefined,
  fieldName: string,
): unknown[] | ValidationIssue {
  if (raw === undefined || raw === null) {
    return [];
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      return { field: fieldName, message: `${fieldName} must be a JSON array` };
    }
    return parsed;
  } catch {
    return { field: fieldName, message: `${fieldName} must be valid JSON` };
  }
}

export function validateEducationEntries(entries: unknown[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  entries.forEach((entry, index) => {
    const prefix = `education[${index}]`;
    if (!entry || typeof entry !== 'object') {
      issues.push({ field: prefix, message: 'Each education entry must be an object' });
      return;
    }
    const o = entry as Record<string, unknown>;
    const institution = trimOrEmpty(o.institution);
    const degree = trimOrEmpty(o.degree);
    const fieldOfStudy = trimOrEmpty(o.fieldOfStudy);
    if (!institution) issues.push({ field: `${prefix}.institution`, message: 'institution is required' });
    if (!degree) issues.push({ field: `${prefix}.degree`, message: 'degree is required' });
    if (!fieldOfStudy)
      issues.push({ field: `${prefix}.fieldOfStudy`, message: 'fieldOfStudy is required' });

    const sd = optionalIsoDate(o.startDate, `${prefix}.startDate`);
    if (!sd.ok) issues.push(sd.issue);
    const ed = optionalIsoDate(o.endDate, `${prefix}.endDate`);
    if (!ed.ok) issues.push(ed.issue);
  });
  return issues;
}

export function validateExperienceEntries(entries: unknown[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  entries.forEach((entry, index) => {
    const prefix = `experience[${index}]`;
    if (!entry || typeof entry !== 'object') {
      issues.push({ field: prefix, message: 'Each experience entry must be an object' });
      return;
    }
    const o = entry as Record<string, unknown>;
    const companyName = trimOrEmpty(o.companyName);
    const jobTitle = trimOrEmpty(o.jobTitle);
    if (!companyName) issues.push({ field: `${prefix}.companyName`, message: 'companyName is required' });
    if (!jobTitle) issues.push({ field: `${prefix}.jobTitle`, message: 'jobTitle is required' });

    const startParsed = parseRequiredIsoDate(o.startDate, `${prefix}.startDate`);
    if (startParsed instanceof Date) {
      // ok
    } else {
      issues.push(startParsed);
    }

    const endParsed = optionalIsoDate(o.endDate, `${prefix}.endDate`);
    if (!endParsed.ok) issues.push(endParsed.issue);

    if (o.isCurrent !== undefined && typeof o.isCurrent !== 'boolean') {
      issues.push({ field: `${prefix}.isCurrent`, message: 'isCurrent must be a boolean when provided' });
    }
  });
  return issues;
}

function mapEducation(entries: unknown[]): EducationCreatePayload[] {
  return entries.map((entry) => {
    const o = entry as Record<string, unknown>;
    const sd = optionalIsoDate(o.startDate, 'startDate');
    const ed = optionalIsoDate(o.endDate, 'endDate');
    const desc = trimOrEmpty(o.description);
    return {
      institution: trimOrEmpty(o.institution),
      degree: trimOrEmpty(o.degree),
      fieldOfStudy: trimOrEmpty(o.fieldOfStudy),
      ...(sd.ok && sd.date ? { startDate: sd.date } : {}),
      ...(ed.ok && ed.date ? { endDate: ed.date } : {}),
      ...(desc ? { description: desc } : {}),
    };
  });
}

function mapExperience(entries: unknown[]): ExperienceCreatePayload[] {
  return entries.map((entry) => {
    const o = entry as Record<string, unknown>;
    const startParsed = parseRequiredIsoDate(o.startDate, 'startDate');
    if (!(startParsed instanceof Date)) {
      throw new Error('Experience mapping ran without prior validation');
    }
    const startDate = startParsed;
    const ed = optionalIsoDate(o.endDate, 'endDate');
    const desc = trimOrEmpty(o.description);
    return {
      companyName: trimOrEmpty(o.companyName),
      jobTitle: trimOrEmpty(o.jobTitle),
      startDate,
      ...(ed.ok && ed.date ? { endDate: ed.date } : {}),
      ...(desc ? { description: desc } : {}),
      ...(typeof o.isCurrent === 'boolean' ? { isCurrent: o.isCurrent } : {}),
    };
  });
}

export type ParsedCandidateCreateBody = CandidateCreatePayload;

/**
 * Parse multipart text fields and validate structure for POST /api/candidates.
 */
export function parseAndValidateCandidateMultipart(
  body: Record<string, string | undefined>,
): { ok: true; data: ParsedCandidateCreateBody } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  const firstName = trimOrEmpty(body.firstName);
  const lastName = trimOrEmpty(body.lastName);
  const email = trimOrEmpty(body.email).toLowerCase();
  const phoneRaw = trimOrEmpty(body.phone);
  const addressRaw = trimOrEmpty(body.address);

  if (!firstName) issues.push({ field: 'firstName', message: 'firstName is required' });
  else if (firstName.length > NAME_MAX)
    issues.push({ field: 'firstName', message: `firstName must be at most ${NAME_MAX} characters` });

  if (!lastName) issues.push({ field: 'lastName', message: 'lastName is required' });
  else if (lastName.length > NAME_MAX)
    issues.push({ field: 'lastName', message: `lastName must be at most ${NAME_MAX} characters` });

  if (!email) issues.push({ field: 'email', message: 'email is required' });
  else if (!isValidEmailFormat(email)) issues.push({ field: 'email', message: 'email format is invalid' });

  let phone: string | undefined;
  if (phoneRaw) {
    if (!isValidPhoneFormat(phoneRaw)) {
      issues.push({
        field: 'phone',
        message: 'phone format is invalid (use 7–15 digits; optional + prefix and separators)',
      });
    } else {
      phone = phoneRaw.trim();
    }
  }

  const address = addressRaw || undefined;

  const eduParsed = parseJsonArrayField(body.education, 'education');
  if (!Array.isArray(eduParsed)) {
    issues.push(eduParsed);
  } else {
    issues.push(...validateEducationEntries(eduParsed));
  }

  const expParsed = parseJsonArrayField(body.experience, 'experience');
  if (!Array.isArray(expParsed)) {
    issues.push(expParsed);
  } else {
    issues.push(...validateExperienceEntries(expParsed));
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const education =
    Array.isArray(eduParsed) && eduParsed.length > 0 ? mapEducation(eduParsed) : undefined;
  const experience =
    Array.isArray(expParsed) && expParsed.length > 0 ? mapExperience(expParsed) : undefined;

  const data: ParsedCandidateCreateBody = {
    firstName,
    lastName,
    email,
    ...(phone !== undefined ? { phone } : {}),
    ...(address !== undefined ? { address } : {}),
    ...(education !== undefined ? { education } : {}),
    ...(experience !== undefined ? { experience } : {}),
  };

  return { ok: true, data };
}
