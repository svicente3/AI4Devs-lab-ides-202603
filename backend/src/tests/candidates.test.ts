/**
 * Integration tests: requires Postgres reachable via DATABASE_URL (resolved string, not `${VAR}` placeholders)
 * and applied migrations (`npx prisma migrate deploy`).
 */
import request from 'supertest';
import { randomUUID } from 'crypto';
import { app } from '../index';

describe('POST /api/candidates', () => {
  const uniqueEmail = (): string => `candidate-${randomUUID()}@example.test`;

  it('creates a candidate with all fields including nested education and experience', async () => {
    const email = uniqueEmail();
    const education = JSON.stringify([
      {
        institution: 'Stanford University',
        degree: 'BS',
        fieldOfStudy: 'Computer Science',
        startDate: '2016-09-01T00:00:00.000Z',
        endDate: '2020-05-31T00:00:00.000Z',
        description: 'Honors program',
      },
    ]);
    const experience = JSON.stringify([
      {
        companyName: 'Acme Corp',
        jobTitle: 'Software Engineer',
        startDate: '2020-06-01T00:00:00.000Z',
        description: 'Backend APIs',
        isCurrent: true,
      },
    ]);

    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Ada')
      .field('lastName', 'Lovelace')
      .field('email', email)
      .field('phone', '+1 (415) 555-0199')
      .field('address', '123 Innovation Way')
      .field('education', education)
      .field('experience', experience);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.error).toBeNull();
    expect(res.body.data).toMatchObject({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email,
      phone: '+1 (415) 555-0199',
      address: '123 Innovation Way',
      cvFilePath: null,
    });
    expect(res.body.data.education).toHaveLength(1);
    expect(res.body.data.experience).toHaveLength(1);
    expect(res.body.data.id).toBeDefined();
  });

  it('creates a candidate with minimal required fields only', async () => {
    const email = uniqueEmail();
    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Alan')
      .field('lastName', 'Turing')
      .field('email', email);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.data.email).toBe(email);
    expect(res.body.data.cvFilePath).toBeNull();
    expect(res.body.data.education).toEqual([]);
    expect(res.body.data.experience).toEqual([]);
  });

  it('returns 400 when email format is invalid', async () => {
    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Grace')
      .field('lastName', 'Hopper')
      .field('email', 'not-an-email');

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.details.some((d: { field: string }) => d.field === 'email')).toBe(true);
  });

  it('returns 409 when email already exists', async () => {
    const email = uniqueEmail();
    const first = await request(app)
      .post('/api/candidates')
      .field('firstName', 'First')
      .field('lastName', 'User')
      .field('email', email);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Second')
      .field('lastName', 'User')
      .field('email', email);

    expect(second.status).toBe(409);
    expect(second.body.code).toBe('CONFLICT');
    expect(second.body.error).toContain('email');
  });

  it('accepts a valid PDF upload as CV', async () => {
    const email = uniqueEmail();
    const pdfBytes = Buffer.from(
      '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n',
      'utf8',
    );

    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Pdf')
      .field('lastName', 'Candidate')
      .field('email', email)
      .attach('cv', pdfBytes, {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.cvFilePath).toMatch(/^uploads\/cvs\/[\w-]+\.pdf$/);
  });

  it('returns 400 when CV file type is invalid', async () => {
    const email = uniqueEmail();
    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Txt')
      .field('lastName', 'Candidate')
      .field('email', email)
      .attach('cv', Buffer.from('not a pdf'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.error).toMatch(/PDF|docx/i);
  });

  it('returns 413 when CV exceeds 5 MB', async () => {
    const email = uniqueEmail();
    const huge = Buffer.alloc(6 * 1024 * 1024, 0x41);

    const res = await request(app)
      .post('/api/candidates')
      .field('firstName', 'Big')
      .field('lastName', 'File')
      .field('email', email)
      .attach('cv', huge, {
        filename: 'large.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
