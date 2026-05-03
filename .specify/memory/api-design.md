# API Design & Integration Standards

Reference: `AGENTS.md` Section 2 (Architecture); `constitution.md` → Integration is King

---

## REST Conventions (Phase 1)

| Operation | Method | Endpoint | Request | Response |
|-----------|--------|----------|---------|----------|
| List | GET | `/api/{resource}` | Query params (filter, sort, page) | Array + metadata |
| Get One | GET | `/api/{resource}/:id` | – | Single object |
| Create | POST | `/api/{resource}` | JSON body | Created object (201) |
| Update | PATCH | `/api/{resource}/:id` | JSON body (partial) | Updated object |
| Delete | DELETE | `/api/{resource}/:id` | – | 204 No Content |

---

## Response Formats

### Success Response

```json
{
  "data": { /* single object or array */ },
  "status": "success",
  "error": null
}
```

### Error Response

```json
{
  "status": "error",
  "error": "Descriptive error message",
  "code": "ERROR_CODE"
}
```

Error codes:
- `VALIDATION_ERROR` – Invalid input
- `NOT_FOUND` – Resource doesn't exist
- `CONFLICT` – Duplicate resource (e.g., email)
- `INTERNAL_ERROR` – Server error

---

## Frontend-Backend Contract

### Base URL

```typescript
// frontend/src/services/api.ts
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3010/api';
```

### Request Headers

```typescript
const headers = {
  'Content-Type': 'application/json',
  // Authorization header added in Phase 2
};
```

### Fetch Wrapper Pattern

```typescript
// frontend/src/services/api.ts
export async function apiCall<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return res.json();
}
```

### API Service Pattern

```typescript
// frontend/src/services/jobsApi.ts
export const jobsApi = {
  create: async (payload: JobCreatePayload): Promise<Job> => {
    const res = await apiCall('/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res;
  },
  list: async (): Promise<Job[]> => {
    const res = await apiCall('/jobs');
    return Array.isArray(res) ? res : res.data;
  },
  getById: async (id: string): Promise<Job> => {
    return apiCall(`/jobs/${id}`);
  },
  update: async (id: string, payload: Partial<Job>): Promise<Job> => {
    return apiCall(`/jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  delete: async (id: string): Promise<void> => {
    return apiCall(`/jobs/${id}`, { method: 'DELETE' });
  },
};
```

---

## Data Transfer Objects (DTOs)

### Frontend Types

```typescript
// frontend/src/types/index.ts
export interface Job {
  id: number;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobCreatePayload {
  title: string;
  description: string;
}

export interface Applicant {
  id: number;
  email: string;
  name: string;
}

export interface Application {
  id: number;
  jobId: number;
  applicantId: number;
  status: 'pending' | 'reviewed' | 'rejected' | 'selected';
}
```

### Backend Types

```typescript
// backend/src/types/index.ts
// Re-export Prisma generated types
export type { Job, Applicant, Application } from '@prisma/client';

// Custom payload types
export interface JobCreatePayload {
  title: string;
  description: string;
}
```

**Rule**: Frontend types mirror backend Prisma models. Keep in sync using shared types file (future: consider monorepo types package).

---

## Environment & CORS Setup

### Backend (.env)

```
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@localhost:5432/lti_db
PORT=3010
```

### Frontend (.env.local)

```
REACT_APP_API_URL=http://localhost:3010/api
```

### Docker Compose (PostgreSQL)

```yaml
version: '3.9'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: lti_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

---

## Integration Testing (Backend)

Verify API contract via integration tests:

```typescript
// backend/src/tests/jobs.test.ts
import request from 'supertest';
import { app } from '../index';

describe('Jobs API', () => {
  test('POST /api/jobs creates a new job', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .send({ title: 'Engineer', description: 'Build things' });
    
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.status).toBe('success');
  });

  test('GET /api/jobs returns array', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
```

---

**Last Updated**: May 3, 2026
