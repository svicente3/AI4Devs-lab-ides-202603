import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { CandidateResponse } from '../../types';
import { CandidatesApiError, createCandidate } from '../../services/candidatesApi';
import type { EducationRowValues, ExperienceRowValues } from '../../utils/candidateFormValidation';
import {
  buildEducationPayload,
  buildExperiencePayload,
  validateCandidateForm,
} from '../../utils/candidateFormValidation';
import { Snackbar } from '../common/Snackbar';
import styles from './CandidateForm.module.css';

export interface CandidateFormProps {
  onSuccess?: (candidate: CandidateResponse) => void;
  onError?: (error: Error) => void;
  onNavigateHome?: () => void;
}

type EducationRow = EducationRowValues & { id: string };
type ExperienceRow = ExperienceRowValues & { id: string };

function newRowId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function emptyEducationRow(): EducationRow {
  return {
    id: newRowId(),
    institution: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    description: '',
  };
}

function emptyExperienceRow(): ExperienceRow {
  return {
    id: newRowId(),
    companyName: '',
    jobTitle: '',
    startDate: '',
    endDate: '',
    description: '',
    isCurrent: false,
  };
}

export const CandidateForm: React.FC<CandidateFormProps> = ({ onSuccess, onError, onNavigateHome }) => {
  const rootId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [educationRows, setEducationRows] = useState<EducationRow[]>([]);
  const [experienceRows, setExperienceRows] = useState<ExperienceRow[]>([]);
  const [cvFile, setCvFile] = useState<File | null>(null);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [serverDetails, setServerDetails] = useState<{ field: string; message: string }[] | null>(
    null,
  );
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const [snackbarType, setSnackbarType] = useState<'success' | 'error'>('success');

  const formValues = useMemo(
    () => ({
      firstName,
      lastName,
      email,
      phone,
      address,
      education: educationRows.map(({ id: _id, ...rest }) => rest),
      experience: experienceRows.map(({ id: _id, ...rest }) => rest),
    }),
    [firstName, lastName, email, phone, address, educationRows, experienceRows],
  );

  const fieldErrors = useMemo(() => validateCandidateForm(formValues, cvFile), [formValues, cvFile]);

  const showFieldError = useCallback(
    (fieldKey: string): string | undefined => {
      const msg = fieldErrors[fieldKey];
      if (!msg) return undefined;
      if (submitAttempted || touched[fieldKey]) return msg;
      return undefined;
    },
    [fieldErrors, submitAttempted, touched],
  );

  const touch = useCallback((fieldKey: string) => {
    setTouched((prev) => ({ ...prev, [fieldKey]: true }));
  }, []);

  const resetForm = useCallback(() => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setEducationRows([]);
    setExperienceRows([]);
    setCvFile(null);
    setTouched({});
    setSubmitAttempted(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleClear = useCallback(() => {
    if (isSubmitting) return;
    resetForm();
    setSuccessMessage(null);
    setServerMessage(null);
    setServerDetails(null);
  }, [isSubmitting, resetForm]);

  const handleCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setCvFile(file);
    touch('cv');
    setSuccessMessage(null);
    setServerMessage(null);
    setServerDetails(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setSubmitAttempted(true);
    setSuccessMessage(null);
    setServerMessage(null);
    setServerDetails(null);

    const errs = validateCandidateForm(formValues, cvFile);
    if (Object.keys(errs).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    const fd = new FormData();
    fd.append('firstName', firstName.trim());
    fd.append('lastName', lastName.trim());
    fd.append('email', email.trim().toLowerCase());
    if (phone.trim()) fd.append('phone', phone.trim());
    if (address.trim()) fd.append('address', address.trim());

    const edu = buildEducationPayload(formValues.education);
    if (edu.length > 0) fd.append('education', JSON.stringify(edu));

    const exp = buildExperiencePayload(formValues.experience);
    if (exp.length > 0) fd.append('experience', JSON.stringify(exp));

    if (cvFile) fd.append('cv', cvFile);

    try {
      const candidate = await createCandidate(fd);
      const msg = `Candidate ${candidate.firstName} ${candidate.lastName} was added successfully.`;
      setSuccessMessage(msg);
      setSnackbarMessage(msg);
      setSnackbarType('success');
      resetForm();
      onSuccess?.(candidate);
      
      // Navigate home after a brief delay to allow snackbar animation to complete
      setTimeout(() => {
        onNavigateHome?.();
      }, 500);
    } catch (err: unknown) {
      if (err instanceof CandidatesApiError) {
        setServerMessage(err.message);
        setServerDetails(err.details ?? null);
        setSnackbarMessage(err.message);
      } else if (err instanceof Error) {
        setServerMessage(err.message);
        setServerDetails(null);
        setSnackbarMessage(err.message);
      } else {
        const msg = 'Something went wrong. Please try again.';
        setServerMessage(msg);
        setServerDetails(null);
        setSnackbarMessage(msg);
      }
      setSnackbarType('error');
      const errObj = err instanceof Error ? err : new Error(String(err));
      onError?.(errObj);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const updateEducation = (index: number, patch: Partial<EducationRowValues>) => {
    setEducationRows((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  };

  const removeEducation = (index: number) => {
    setEducationRows((rows) => rows.filter((_, i) => i !== index));
  };

  const updateExperience = (index: number, patch: Partial<ExperienceRowValues>) => {
    setExperienceRows((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  };

  const removeExperience = (index: number) => {
    setExperienceRows((rows) => rows.filter((_, i) => i !== index));
  };

  const fieldInputProps = (fieldKey: string) => ({
    'aria-invalid': Boolean(showFieldError(fieldKey)),
    'aria-describedby': showFieldError(fieldKey) ? `${rootId}-${fieldKey}-err` : undefined,
  });

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
    >
      <h1 className={styles.title}>Add candidate</h1>
      <p className={styles.subtitle}>Submit a new applicant to the ATS. Fields marked * are required.</p>

      {successMessage ? (
        <div
          className={`${styles.banner} ${styles.bannerSuccess}`}
          role="status"
          aria-live="polite"
        >
          {successMessage}
        </div>
      ) : null}

      {serverMessage ? (
        <div
          className={`${styles.banner} ${styles.bannerError}`}
          role="alert"
          aria-live="assertive"
        >
          <div>{serverMessage}</div>
          {serverDetails?.length ? (
            <ul className={styles.bannerDetailList}>
              {serverDetails.map((d) => (
                <li key={`${d.field}-${d.message}`}>
                  <strong>{d.field}</strong>: {d.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Contact</legend>
        <div className={`${styles.grid} ${styles.gridTwo}`}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${rootId}-firstName`}>
              First name *
            </label>
            <input
              id={`${rootId}-firstName`}
              className={`${styles.input} ${showFieldError('firstName') ? styles.inputInvalid : ''}`}
              type="text"
              autoComplete="given-name"
              maxLength={100}
              value={firstName}
              onChange={(ev) => setFirstName(ev.target.value)}
              onBlur={() => touch('firstName')}
              disabled={isSubmitting}
              {...fieldInputProps('firstName')}
            />
            {showFieldError('firstName') ? (
              <p id={`${rootId}-firstName-err`} className={styles.errorText}>
                {showFieldError('firstName')}
              </p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${rootId}-lastName`}>
              Last name *
            </label>
            <input
              id={`${rootId}-lastName`}
              className={`${styles.input} ${showFieldError('lastName') ? styles.inputInvalid : ''}`}
              type="text"
              autoComplete="family-name"
              maxLength={100}
              value={lastName}
              onChange={(ev) => setLastName(ev.target.value)}
              onBlur={() => touch('lastName')}
              disabled={isSubmitting}
              {...fieldInputProps('lastName')}
            />
            {showFieldError('lastName') ? (
              <p id={`${rootId}-lastName-err`} className={styles.errorText}>
                {showFieldError('lastName')}
              </p>
            ) : null}
          </div>
        </div>

        <div className={`${styles.grid}`} style={{ marginTop: '1rem' }}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${rootId}-email`}>
              Email *
            </label>
            <input
              id={`${rootId}-email`}
              className={`${styles.input} ${showFieldError('email') ? styles.inputInvalid : ''}`}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              onBlur={() => touch('email')}
              disabled={isSubmitting}
              {...fieldInputProps('email')}
            />
            {showFieldError('email') ? (
              <p id={`${rootId}-email-err`} className={styles.errorText}>
                {showFieldError('email')}
              </p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${rootId}-phone`}>
              Phone <span className={styles.optionalHint}>(optional)</span>
            </label>
            <input
              id={`${rootId}-phone`}
              className={`${styles.input} ${showFieldError('phone') ? styles.inputInvalid : ''}`}
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={phone}
              onChange={(ev) => setPhone(ev.target.value)}
              onBlur={() => touch('phone')}
              disabled={isSubmitting}
              {...fieldInputProps('phone')}
            />
            {showFieldError('phone') ? (
              <p id={`${rootId}-phone-err`} className={styles.errorText}>
                {showFieldError('phone')}
              </p>
            ) : (
              <p className={styles.hint}>7–15 digits; optional + and common separators.</p>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${rootId}-address`}>
              Address <span className={styles.optionalHint}>(optional)</span>
            </label>
            <textarea
              id={`${rootId}-address`}
              className={`${styles.textarea}`}
              autoComplete="street-address"
              value={address}
              onChange={(ev) => setAddress(ev.target.value)}
              disabled={isSubmitting}
              rows={3}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Education</legend>
        <p className={styles.hint}>Add degrees or training. Leave empty if none.</p>
        {educationRows.map((row, index) => (
          <div key={row.id} className={styles.rowCard}>
            <div className={styles.rowHeader}>
              <h3 className={styles.rowTitle}>Education entry {index + 1}</h3>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonDanger}`}
                onClick={() => removeEducation(index)}
                disabled={isSubmitting}
              >
                Remove
              </button>
            </div>
            <div className={`${styles.grid} ${styles.gridTwo}`}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-inst`}>
                  Institution
                </label>
                <input
                  id={`${rootId}-edu-${row.id}-inst`}
                  className={`${styles.input} ${showFieldError(`education.${index}.institution`) ? styles.inputInvalid : ''}`}
                  value={row.institution}
                  onChange={(ev) => updateEducation(index, { institution: ev.target.value })}
                  onBlur={() => touch(`education.${index}.institution`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`education.${index}.institution`))}
                  aria-describedby={
                    showFieldError(`education.${index}.institution`)
                      ? `${rootId}-edu-${row.id}-inst-err`
                      : undefined
                  }
                />
                {showFieldError(`education.${index}.institution`) ? (
                  <p id={`${rootId}-edu-${row.id}-inst-err`} className={styles.errorText}>
                    {showFieldError(`education.${index}.institution`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-deg`}>
                  Degree
                </label>
                <input
                  id={`${rootId}-edu-${row.id}-deg`}
                  className={`${styles.input} ${showFieldError(`education.${index}.degree`) ? styles.inputInvalid : ''}`}
                  value={row.degree}
                  onChange={(ev) => updateEducation(index, { degree: ev.target.value })}
                  onBlur={() => touch(`education.${index}.degree`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`education.${index}.degree`))}
                  aria-describedby={
                    showFieldError(`education.${index}.degree`)
                      ? `${rootId}-edu-${row.id}-deg-err`
                      : undefined
                  }
                />
                {showFieldError(`education.${index}.degree`) ? (
                  <p id={`${rootId}-edu-${row.id}-deg-err`} className={styles.errorText}>
                    {showFieldError(`education.${index}.degree`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-fos`}>
                  Field of study
                </label>
                <input
                  id={`${rootId}-edu-${row.id}-fos`}
                  className={`${styles.input} ${showFieldError(`education.${index}.fieldOfStudy`) ? styles.inputInvalid : ''}`}
                  value={row.fieldOfStudy}
                  onChange={(ev) => updateEducation(index, { fieldOfStudy: ev.target.value })}
                  onBlur={() => touch(`education.${index}.fieldOfStudy`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`education.${index}.fieldOfStudy`))}
                  aria-describedby={
                    showFieldError(`education.${index}.fieldOfStudy`)
                      ? `${rootId}-edu-${row.id}-fos-err`
                      : undefined
                  }
                />
                {showFieldError(`education.${index}.fieldOfStudy`) ? (
                  <p id={`${rootId}-edu-${row.id}-fos-err`} className={styles.errorText}>
                    {showFieldError(`education.${index}.fieldOfStudy`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-sd`}>
                  Start date <span className={styles.optionalHint}>(optional)</span>
                </label>
                <input
                  id={`${rootId}-edu-${row.id}-sd`}
                  className={`${styles.input} ${showFieldError(`education.${index}.startDate`) ? styles.inputInvalid : ''}`}
                  type="date"
                  value={row.startDate}
                  onChange={(ev) => updateEducation(index, { startDate: ev.target.value })}
                  onBlur={() => touch(`education.${index}.startDate`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`education.${index}.startDate`))}
                  aria-describedby={
                    showFieldError(`education.${index}.startDate`)
                      ? `${rootId}-edu-${row.id}-sd-err`
                      : undefined
                  }
                />
                {showFieldError(`education.${index}.startDate`) ? (
                  <p id={`${rootId}-edu-${row.id}-sd-err`} className={styles.errorText}>
                    {showFieldError(`education.${index}.startDate`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-ed`}>
                  End date <span className={styles.optionalHint}>(optional)</span>
                </label>
                <input
                  id={`${rootId}-edu-${row.id}-ed`}
                  className={`${styles.input} ${showFieldError(`education.${index}.endDate`) ? styles.inputInvalid : ''}`}
                  type="date"
                  value={row.endDate}
                  onChange={(ev) => updateEducation(index, { endDate: ev.target.value })}
                  onBlur={() => touch(`education.${index}.endDate`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`education.${index}.endDate`))}
                  aria-describedby={
                    showFieldError(`education.${index}.endDate`)
                      ? `${rootId}-edu-${row.id}-ed-err`
                      : undefined
                  }
                />
                {showFieldError(`education.${index}.endDate`) ? (
                  <p id={`${rootId}-edu-${row.id}-ed-err`} className={styles.errorText}>
                    {showFieldError(`education.${index}.endDate`)}
                  </p>
                ) : null}
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor={`${rootId}-edu-${row.id}-desc`}>
                Description <span className={styles.optionalHint}>(optional)</span>
              </label>
              <textarea
                id={`${rootId}-edu-${row.id}-desc`}
                className={styles.textarea}
                value={row.description}
                onChange={(ev) => updateEducation(index, { description: ev.target.value })}
                disabled={isSubmitting}
                rows={2}
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className={`${styles.button} ${styles.buttonGhost}`}
          onClick={() => setEducationRows((rows) => [...rows, emptyEducationRow()])}
          disabled={isSubmitting}
        >
          + Add education
        </button>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Experience</legend>
        <p className={styles.hint}>Add roles where relevant. Start date is required for each entry you add.</p>
        {experienceRows.map((row, index) => (
          <div key={row.id} className={styles.rowCard}>
            <div className={styles.rowHeader}>
              <h3 className={styles.rowTitle}>Role {index + 1}</h3>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonDanger}`}
                onClick={() => removeExperience(index)}
                disabled={isSubmitting}
              >
                Remove
              </button>
            </div>
            <div className={`${styles.grid} ${styles.gridTwo}`}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-ex-${row.id}-co`}>
                  Company
                </label>
                <input
                  id={`${rootId}-ex-${row.id}-co`}
                  className={`${styles.input} ${showFieldError(`experience.${index}.companyName`) ? styles.inputInvalid : ''}`}
                  value={row.companyName}
                  onChange={(ev) => updateExperience(index, { companyName: ev.target.value })}
                  onBlur={() => touch(`experience.${index}.companyName`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`experience.${index}.companyName`))}
                  aria-describedby={
                    showFieldError(`experience.${index}.companyName`)
                      ? `${rootId}-ex-${row.id}-co-err`
                      : undefined
                  }
                />
                {showFieldError(`experience.${index}.companyName`) ? (
                  <p id={`${rootId}-ex-${row.id}-co-err`} className={styles.errorText}>
                    {showFieldError(`experience.${index}.companyName`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-ex-${row.id}-title`}>
                  Job title
                </label>
                <input
                  id={`${rootId}-ex-${row.id}-title`}
                  className={`${styles.input} ${showFieldError(`experience.${index}.jobTitle`) ? styles.inputInvalid : ''}`}
                  value={row.jobTitle}
                  onChange={(ev) => updateExperience(index, { jobTitle: ev.target.value })}
                  onBlur={() => touch(`experience.${index}.jobTitle`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`experience.${index}.jobTitle`))}
                  aria-describedby={
                    showFieldError(`experience.${index}.jobTitle`)
                      ? `${rootId}-ex-${row.id}-title-err`
                      : undefined
                  }
                />
                {showFieldError(`experience.${index}.jobTitle`) ? (
                  <p id={`${rootId}-ex-${row.id}-title-err`} className={styles.errorText}>
                    {showFieldError(`experience.${index}.jobTitle`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-ex-${row.id}-sd`}>
                  Start date *
                </label>
                <input
                  id={`${rootId}-ex-${row.id}-sd`}
                  className={`${styles.input} ${showFieldError(`experience.${index}.startDate`) ? styles.inputInvalid : ''}`}
                  type="date"
                  value={row.startDate}
                  onChange={(ev) => updateExperience(index, { startDate: ev.target.value })}
                  onBlur={() => touch(`experience.${index}.startDate`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`experience.${index}.startDate`))}
                  aria-describedby={
                    showFieldError(`experience.${index}.startDate`)
                      ? `${rootId}-ex-${row.id}-sd-err`
                      : undefined
                  }
                />
                {showFieldError(`experience.${index}.startDate`) ? (
                  <p id={`${rootId}-ex-${row.id}-sd-err`} className={styles.errorText}>
                    {showFieldError(`experience.${index}.startDate`)}
                  </p>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${rootId}-ex-${row.id}-ed`}>
                  End date <span className={styles.optionalHint}>(optional)</span>
                </label>
                <input
                  id={`${rootId}-ex-${row.id}-ed`}
                  className={`${styles.input} ${showFieldError(`experience.${index}.endDate`) ? styles.inputInvalid : ''}`}
                  type="date"
                  value={row.endDate}
                  onChange={(ev) => updateExperience(index, { endDate: ev.target.value })}
                  onBlur={() => touch(`experience.${index}.endDate`)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(showFieldError(`experience.${index}.endDate`))}
                  aria-describedby={
                    showFieldError(`experience.${index}.endDate`)
                      ? `${rootId}-ex-${row.id}-ed-err`
                      : undefined
                  }
                />
                {showFieldError(`experience.${index}.endDate`) ? (
                  <p id={`${rootId}-ex-${row.id}-ed-err`} className={styles.errorText}>
                    {showFieldError(`experience.${index}.endDate`)}
                  </p>
                ) : null}
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor={`${rootId}-ex-${row.id}-desc`}>
                Description <span className={styles.optionalHint}>(optional)</span>
              </label>
              <textarea
                id={`${rootId}-ex-${row.id}-desc`}
                className={styles.textarea}
                value={row.description}
                onChange={(ev) => updateExperience(index, { description: ev.target.value })}
                disabled={isSubmitting}
                rows={2}
              />
            </div>
            <div className={styles.checkboxRow}>
              <input
                id={`${rootId}-ex-${row.id}-current`}
                type="checkbox"
                checked={row.isCurrent}
                onChange={(ev) => updateExperience(index, { isCurrent: ev.target.checked })}
                disabled={isSubmitting}
              />
              <label htmlFor={`${rootId}-ex-${row.id}-current`}>I currently work here</label>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={`${styles.button} ${styles.buttonGhost}`}
          onClick={() => setExperienceRows((rows) => [...rows, emptyExperienceRow()])}
          disabled={isSubmitting}
        >
          + Add experience
        </button>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Résumé / CV</legend>
        <div className={styles.field}>
          <span className={styles.label} id={`${rootId}-cv-label`}>
            Upload CV <span className={styles.optionalHint}>(optional, PDF or DOCX, max 5 MB)</span>
          </span>
          <div className={styles.fileRow}>
            <input
              ref={fileInputRef}
              id={`${rootId}-cv`}
              className={styles.visuallyHidden}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleCvChange}
              disabled={isSubmitting}
              aria-labelledby={`${rootId}-cv-label`}
              aria-invalid={Boolean(showFieldError('cv'))}
              aria-describedby={
                showFieldError('cv') ? `${rootId}-cv-err` : `${rootId}-cv-hint`
              }
            />
            <button
              type="button"
              className={styles.fileButton}
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
            >
              Choose file
            </button>
            <span className={styles.fileName} id={`${rootId}-cv-hint`}>
              {cvFile ? cvFile.name : 'No file selected'}
            </span>
          </div>
          {showFieldError('cv') ? (
            <p id={`${rootId}-cv-err`} className={styles.errorText}>
              {showFieldError('cv')}
            </p>
          ) : null}
        </div>
      </fieldset>

      <div className={styles.actionsRow}>
        <button
          type="submit"
          className={`${styles.button} ${styles.buttonPrimary}`}
          disabled={isSubmitting}
          aria-disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span className={styles.spinner} aria-hidden />
              Saving…
            </>
          ) : (
            'Submit candidate'
          )}
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonSecondary}`}
          onClick={handleClear}
          disabled={isSubmitting}
        >
          Clear form
        </button>
      </div>

      {snackbarMessage && (
        <Snackbar
          message={snackbarMessage}
          type={snackbarType}
          duration={3000}
          onClose={() => setSnackbarMessage(null)}
        />
      )}
    </form>
  );
};
