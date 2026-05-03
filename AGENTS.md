# LTI - Technical Standards & Development Guide (AGENTS.md)

**Authoritative reference** for tech stack, architecture patterns, and code standards.

Works with:
- **`constitution.md`** – *Why* we build; Phase 1 scope; principles & decisions
- **Topic files** (`.specify/memory/`) – Detailed guidance for specific domains

---

## Tech Stack Standards

| Component | Version | Purpose |
|-----------|---------|---------|
| **Node.js** | 18+ (LTS) | Backend runtime |
| **TypeScript** | 4.9.5 | Type safety (strict mode both layers) |
| **Express** | 4.19.2 | Backend framework |
| **React** | 18.3.1 | Frontend framework |
| **Prisma** | 5.13.0 | ORM + database abstraction |
| **PostgreSQL** | 15+ | Relational database |
| **Jest** | 29.7.0 | Test runner (backend) |
| **Docker** | Latest | Local development & deployment |

**Code Quality**: ESLint 9.2.0 (backend), Prettier 3.2.5 (both layers)

**TypeScript Strict Mode**: Enabled on both frontend & backend. No `any` bypasses without discussion (see Constitution).

---

## Architecture Patterns

### Frontend Architecture (React)

```
frontend/src/
├── components/          # Reusable React components
│   ├── forms/          # Form components
│   ├── layouts/        # Layout components
│   └── common/         # Shared UI components
├── pages/              # Page components
├── hooks/              # Custom React hooks
├── services/           # API communication
├── types/              # TypeScript interfaces
├── utils/              # Helper functions
├── App.tsx
└── index.tsx
```

**Component Pattern**: Functional components with hooks; props explicit (no global state Phase 1).

```tsx
interface JobFormProps {
  onSubmit: (data: JobCreatePayload) => Promise<void>;
  isLoading?: boolean;
}

export const JobForm: React.FC<JobFormProps> = ({ onSubmit, isLoading = false }) => {
  // Implementation
};
```

### Backend Architecture (Express)

```
backend/src/
├── routes/             # API route handlers
├── middleware/         # Express middleware
├── types/              # TypeScript interfaces
├── utils/              # Helper functions
├── db.ts               # Prisma client
└── index.ts            # Server entry point
```

**Route Handler Pattern**:
```typescript
import express, { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  const items = await prisma.item.findMany();
  res.json(items);
});

router.post('/', async (req, res) => {
  const item = await prisma.item.create({ data: req.body });
  res.status(201).json(item);
});

export default router;
```

---

## Code Style & Naming

| Element | Convention | Example |
|---------|-----------|---------|
| Files (components) | PascalCase.tsx | `JobForm.tsx`, `ApplicationList.tsx` |
| Files (utils/services) | camelCase.ts | `jobsApi.ts`, `dateUtils.ts` |
| Variables/functions | camelCase | `const jobCount = 0;` |
| Constants | UPPER_SNAKE_CASE | `const MAX_FILE_SIZE = 5242880;` |
| Types/Interfaces | PascalCase | `interface JobCreatePayload { }` |
| Enum | PascalCase | `enum ApplicationStatus { }` |

**Code Quality**:
- Use `const` by default, `let` if reassignment needed, avoid `var`
- Destructure objects/arrays when appropriate
- Use template literals over concatenation
- Always include TypeScript type annotations

**Before commits**: `npm run lint` and `npx prettier --write "src/**"`

---

## Topic Navigation

**Detailed guidance for specific domains**:

- **[database-design.md](.specify/memory/database-design.md)** – Prisma schema patterns, relationships, migrations, troubleshooting
- **[api-design.md](.specify/memory/api-design.md)** – REST conventions, response formats, DTOs, frontend-backend contract
- **[testing-approach.md](.specify/memory/testing-approach.md)** – Test pyramid, backend/frontend examples, priorities
- **[development-workflow.md](.specify/memory/development-workflow.md)** – Local setup, Docker, git workflow, troubleshooting

---

## Speckit & Copilot Integration

### The Workflow

1. **Specify**: Feature description → `spec.md`
2. **Plan**: Architecture + API contract → `plan.md`
3. **Task**: Ordered, actionable tasks → `tasks.md`
4. **Implement**: Execute tasks; tests first
5. **Review**: Verify spec compliance

### Using Copilot with LTI

Reference this document + topic files when prompting Copilot:

```
I need to add a new endpoint for creating applicants.
Reference:
- AGENTS.md (Architecture Patterns section)
- api-design.md (REST Conventions, Response Formats)
- testing-approach.md (Backend Integration Tests)

Generate:
1. TypeScript interfaces in backend/src/types/index.ts
2. POST /api/applicants route handler
3. Integration test (backend/src/tests/applicants.test.ts)
```

---

## Quick Commands

```bash
# Backend
npm run dev                      # Start dev server
npm run build                    # Compile TypeScript
npm run test                     # Run tests
npm run lint                     # Lint code

# Frontend
npm start                        # Development server
npm run build                    # Production build
npm test                         # Run tests

# Prisma
npx prisma migrate dev           # Create migration
npx prisma studio              # Open DB explorer
npx prisma generate            # Regenerate client

# Docker
docker-compose up -d            # Start services
docker-compose down             # Stop services
```

---

**Version**: 1.0 | **Established**: May 3, 2026 | **Last Updated**: May 3, 2026
