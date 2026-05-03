# Testing Strategy (Phase 1)

Reference: `constitution.md` → Test-Driven Confidence; `AGENTS.md` → Architecture

---

## Testing Pyramid for LTI

**Priority Order (what to test first)**:

1. **Integration tests** (70% effort) – API contract tests: Backend routes + Prisma
2. **Component tests** (20% effort) – React: User interactions on forms, lists
3. **Unit tests** (10% effort) – Utilities: Only if logic is complex or reused

**Rationale**: Full-stack feature verification before isolated unit perfection.

---

## Backend Integration Tests

### Setup

```typescript
// backend/jest.config.js
module.exports = {
  roots: ['<rootDir>/src'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
};
```

### Pattern: API Contract Test

```typescript
// backend/src/tests/jobs.test.ts
import request from 'supertest';
import { app } from '../index';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Jobs API', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('POST /api/jobs creates a new job', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .send({ title: 'Engineer', description: 'Build things' });
    
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.status).toBe('success');
  });

  test('GET /api/jobs returns all jobs', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/jobs/:id returns single job', async () => {
    const job = await prisma.job.create({
      data: { title: 'Test', description: 'Test desc' },
    });
    
    const res = await request(app).get(`/api/jobs/${job.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(job.id);
  });

  test('PATCH /api/jobs/:id updates job', async () => {
    const job = await prisma.job.create({
      data: { title: 'Old Title', description: 'Old desc' },
    });
    
    const res = await request(app)
      .patch(`/api/jobs/${job.id}`)
      .send({ title: 'New Title' });
    
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New Title');
  });

  test('DELETE /api/jobs/:id removes job', async () => {
    const job = await prisma.job.create({
      data: { title: 'To Delete', description: 'Delete me' },
    });
    
    const res = await request(app).delete(`/api/jobs/${job.id}`);
    expect(res.status).toBe(204);
  });
});
```

### Cleanup Between Tests

Use `beforeEach` or `afterEach` to reset database state:

```typescript
afterEach(async () => {
  // Clean up test data
  await prisma.application.deleteMany({});
  await prisma.applicant.deleteMany({});
  await prisma.job.deleteMany({});
});
```

---

## Frontend Component Tests

### Setup

Jest is already configured in Create React App.

### Pattern: Form Component Test

```typescript
// frontend/src/tests/JobForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { JobForm } from '../components/forms/JobForm';

describe('JobForm', () => {
  test('renders form with title and description fields', () => {
    render(<JobForm onSubmit={jest.fn()} />);
    
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByText(/submit/i)).toBeInTheDocument();
  });

  test('submits form with valid data', async () => {
    const mockSubmit = jest.fn().mockResolvedValue(undefined);
    render(<JobForm onSubmit={mockSubmit} />);
    
    fireEvent.change(screen.getByLabelText(/title/i), { 
      target: { value: 'Engineer' } 
    });
    fireEvent.change(screen.getByLabelText(/description/i), { 
      target: { value: 'Build things' } 
    });
    fireEvent.click(screen.getByText(/submit/i));
    
    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith({
        title: 'Engineer',
        description: 'Build things',
      });
    });
  });

  test('shows error on failed submission', async () => {
    const mockSubmit = jest.fn()
      .mockRejectedValueOnce(new Error('API error'));
    
    render(<JobForm onSubmit={mockSubmit} />);
    
    fireEvent.change(screen.getByLabelText(/title/i), { 
      target: { value: 'Test' } 
    });
    fireEvent.click(screen.getByText(/submit/i));
    
    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  test('disables submit button while loading', () => {
    const mockSubmit = jest.fn(() => new Promise(() => {})); // Never resolves
    render(<JobForm onSubmit={mockSubmit} isLoading={true} />);
    
    expect(screen.getByText(/submit/i)).toBeDisabled();
  });
});
```

### Pattern: List Component Test

```typescript
// frontend/src/tests/JobList.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import { JobList } from '../components/JobList';

const mockJobs = [
  { id: 1, title: 'Engineer', description: 'Build', createdAt: '', updatedAt: '' },
  { id: 2, title: 'Designer', description: 'Design', createdAt: '', updatedAt: '' },
];

describe('JobList', () => {
  test('renders list of jobs', async () => {
    render(<JobList jobs={mockJobs} />);
    
    expect(screen.getByText('Engineer')).toBeInTheDocument();
    expect(screen.getByText('Designer')).toBeInTheDocument();
  });

  test('shows empty state when no jobs', () => {
    render(<JobList jobs={[]} />);
    
    expect(screen.getByText(/no jobs/i)).toBeInTheDocument();
  });
});
```

---

## Running Tests

### Backend

```bash
cd backend

# Run all tests
npm run test

# Run with coverage
npm run test -- --coverage

# Watch mode (re-run on file change)
npm run test -- --watch
```

### Frontend

```bash
cd frontend

# Run all tests
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage
```

---

## Test File Locations

- **Backend**: `backend/src/tests/` or colocated (e.g., `jobs.test.ts` next to `jobs.ts`)
- **Frontend**: `frontend/src/tests/` or colocated (e.g., `JobForm.test.tsx` next to `JobForm.tsx`)

---

## When to Test vs. When to Skip

### DO Test

- ✅ API endpoints (every route)
- ✅ Form submission logic
- ✅ Error handling (API failures, validation)
- ✅ Data transformations
- ✅ Database constraints

### SKIP (Phase 1)

- ❌ CSS styling
- ❌ Cosmetic UI layout
- ❌ Third-party library behavior
- ❌ Features in Phase 2+

---

**Last Updated**: May 3, 2026
