/** Mirrors backend `candidateValidation.ts` rules for consistent UX */

export const NAME_MAX = 100;
export const PHONE_MAX = 20;
export const CV_MAX_BYTES = 5 * 1024 * 1024;

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export type CandidateFormErrors = Partial<Record<string, string>>;

export interface EducationRowValues {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface ExperienceRowValues {
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate: string;
  description: string;
  isCurrent: boolean;
}

export interface CandidateFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  education: EducationRowValues[];
  experience: ExperienceRowValues[];
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 255) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function isValidPhoneFormat(phone: string): boolean {
  const trimmed = phone.trim();
  if (!trimmed) return false;
  if (trimmed.length > PHONE_MAX) return false;
  if (!/^[\d\s\-+().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isEducationRowActive(row: EducationRowValues): boolean {
  return !!(
    row.institution.trim() ||
    row.degree.trim() ||
    row.fieldOfStudy.trim() ||
    row.startDate ||
    row.endDate ||
    row.description.trim()
  );
}

export function isExperienceRowActive(row: ExperienceRowValues): boolean {
  return !!(
    row.companyName.trim() ||
    row.jobTitle.trim() ||
    row.startDate ||
    row.endDate ||
    row.description.trim() ||
    row.isCurrent
  );
}

function dateInputToIso(dateStr: string): string | undefined {
  const t = dateStr.trim();
  if (!t) return undefined;
  const d = new Date(`${t}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export function validateDateInput(value: string, fieldKey: string, errors: CandidateFormErrors): void {
  const t = value.trim();
  if (!t) return;
  if (!dateInputToIso(t)) {
    errors[fieldKey] = 'Enter a valid date';
  }
}

const ALLOWED_CV_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
]);

export function validateCvFile(file: File | null): string | undefined {
  if (!file) return undefined;
  if (file.size > CV_MAX_BYTES) {
    return 'CV must be 5 MB or smaller';
  }
  const name = file.name.toLowerCase();
  const extOk = name.endsWith('.pdf') || name.endsWith('.docx');
  if (!extOk) {
    return 'Only PDF (.pdf) or Word (.docx) files are allowed';
  }
  if (file.type && !ALLOWED_CV_MIME.has(file.type)) {
    return 'Only PDF (.pdf) or Word (.docx) files are allowed';
  }
  return undefined;
}

export function validateCandidateForm(values: CandidateFormValues, cvFile: File | null): CandidateFormErrors {
  const errors: CandidateFormErrors = {};

  const fn = values.firstName.trim();
  const ln = values.lastName.trim();
  const em = values.email.trim();

  if (!fn) errors.firstName = 'First name is required';
  else if (fn.length > NAME_MAX) errors.firstName = `First name must be at most ${NAME_MAX} characters`;

  if (!ln) errors.lastName = 'Last name is required';
  else if (ln.length > NAME_MAX) errors.lastName = `Last name must be at most ${NAME_MAX} characters`;

  if (!em) errors.email = 'Email is required';
  else if (!isValidEmailFormat(em)) errors.email = 'Enter a valid email address';

  const phone = values.phone.trim();
  if (phone && !isValidPhoneFormat(phone)) {
    errors.phone =
      'Phone must use 7–15 digits (optional leading + and separators like spaces, dashes, parentheses)';
  }

  const cvErr = validateCvFile(cvFile);
  if (cvErr) errors.cv = cvErr;

  values.education.forEach((row, i) => {
    if (!isEducationRowActive(row)) return;
    const p = `education.${i}`;
    if (!row.institution.trim()) errors[`${p}.institution`] = 'Institution is required';
    if (!row.degree.trim()) errors[`${p}.degree`] = 'Degree is required';
    if (!row.fieldOfStudy.trim()) errors[`${p}.fieldOfStudy`] = 'Field of study is required';
    validateDateInput(row.startDate, `${p}.startDate`, errors);
    validateDateInput(row.endDate, `${p}.endDate`, errors);
  });

  values.experience.forEach((row, i) => {
    if (!isExperienceRowActive(row)) return;
    const p = `experience.${i}`;
    if (!row.companyName.trim()) errors[`${p}.companyName`] = 'Company name is required';
    if (!row.jobTitle.trim()) errors[`${p}.jobTitle`] = 'Job title is required';
    if (!row.startDate.trim()) errors[`${p}.startDate`] = 'Start date is required';
    validateDateInput(row.startDate, `${p}.startDate`, errors);
    validateDateInput(row.endDate, `${p}.endDate`, errors);
  });

  return errors;
}

export function buildEducationPayload(rows: EducationRowValues[]): Record<string, unknown>[] {
  return rows.filter(isEducationRowActive).map((row) => ({
    institution: row.institution.trim(),
    degree: row.degree.trim(),
    fieldOfStudy: row.fieldOfStudy.trim(),
    ...(row.startDate.trim() ? { startDate: dateInputToIso(row.startDate.trim()) } : {}),
    ...(row.endDate.trim() ? { endDate: dateInputToIso(row.endDate.trim()) } : {}),
    ...(row.description.trim() ? { description: row.description.trim() } : {}),
  }));
}

export function buildExperiencePayload(rows: ExperienceRowValues[]): Record<string, unknown>[] {
  return rows.filter(isExperienceRowActive).map((row) => ({
    companyName: row.companyName.trim(),
    jobTitle: row.jobTitle.trim(),
    startDate: dateInputToIso(row.startDate.trim()) as string,
    ...(row.endDate.trim() ? { endDate: dateInputToIso(row.endDate.trim()) } : {}),
    ...(row.description.trim() ? { description: row.description.trim() } : {}),
    ...(row.isCurrent ? { isCurrent: true } : {}),
  }));
}
