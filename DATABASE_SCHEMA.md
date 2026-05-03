# Database Schema Documentation - ATS Candidate Management

**Last Updated:** May 3, 2026  
**Version:** 1.0 - MVP

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture Decisions](#architecture-decisions)
3. [Schema Design](#schema-design)
4. [Models & Relationships](#models--relationships)
5. [Type Definitions](#type-definitions)
6. [Setup & Migration Guide](#setup--migration-guide)
7. [Seed Data](#seed-data)
8. [Query Examples](#query-examples)
9. [Performance Considerations](#performance-considerations)
10. [Future Enhancements](#future-enhancements)

---

## Overview

The ATS (Applicant Tracking System) database schema is designed to manage candidate information for the recruitment process. The schema follows PostgreSQL best practices with Prisma ORM for type-safe database operations.

**Tech Stack:**
- PostgreSQL 15+
- Prisma ORM 5.13.0
- TypeScript 4.9.5+ (strict mode)

---

## Architecture Decisions

### 1. **Separate Models for Education & Experience**

**Decision:** Use separate `Education` and `Experience` models instead of JSON arrays.

**Rationale:**
- **Scalability:** Each candidate can have multiple education records and jobs
- **Query Performance:** Enables efficient filtering (e.g., "find candidates with MBA degrees")
- **Data Integrity:** Enforces schema validation at database level
- **Future Features:** Supports ranking, filtering, and aggregations
- **Normalization:** Follows database normalization principles (3NF)

**Alternative Considered:** JSON arrays (e.g., `education[]`, `experience[]`)
- ❌ Limited query capabilities
- ❌ No schema validation
- ❌ Harder to update individual records
- ❌ Performance degradation with large datasets

### 2. **UUID Primary Keys**

**Decision:** Use UUID (`String`) for Candidate, Education, and Experience models.

**Rationale:**
- Distributed system ready
- Better privacy (non-sequential IDs)
- Easier data migration
- Industry standard for modern applications

### 3. **Cascading Deletes**

**Decision:** Set `onDelete: Cascade` for child models (Education, Experience).

**Rationale:**
- Deleting a candidate automatically removes related education/experience records
- Prevents orphaned records
- Matches business logic: candidate deletion implies removal of all associated data

### 4. **Status Enum**

**Decision:** Use enum for `CandidateStatus` instead of string.

**Rationale:**
- Type safety
- Prevents invalid status values
- Database-level constraint enforcement
- Clear, limited set of valid states

---

## Schema Design

### Database Diagram

```
┌─────────────────────────────────┐
│         CANDIDATE               │
│ ─────────────────────────────── │
│ id (UUID, PK)                   │
│ firstName (VarChar)             │
│ lastName (VarChar)              │
│ email (VarChar, UNIQUE)         │
│ phone (VarChar, nullable)       │
│ address (Text, nullable)        │
│ cvFilePath (VarChar, nullable)  │
│ status (Enum)                   │
│ createdAt (DateTime)            │
│ updatedAt (DateTime)            │
│ Indexes: email, createdAt       │
└──────────────┬──────────────────┘
               │ 1:N
     ┌─────────┴──────────┐
     │                    │
     ▼                    ▼
┌─────────────────┐  ┌──────────────────┐
│   EDUCATION     │  │   EXPERIENCE     │
│ ───────────── │  │ ──────────────── │
│ id (UUID, PK) │  │ id (UUID, PK)    │
│ candidateId   │  │ candidateId      │
│ institution   │  │ companyName      │
│ degree        │  │ jobTitle         │
│ fieldOfStudy  │  │ startDate        │
│ startDate     │  │ endDate (null)   │
│ endDate       │  │ description      │
│ description   │  │ isCurrent        │
│ createdAt     │  │ createdAt        │
│ updatedAt     │  │ updatedAt        │
└─────────────────┘  └──────────────────┘
```

---

## Models & Relationships

### 1. **Candidate Model**

Primary model representing a job applicant.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | UUID | PRIMARY KEY, auto-generated | Unique identifier |
| `firstName` | VarChar(100) | REQUIRED | First name of candidate |
| `lastName` | VarChar(100) | REQUIRED | Last name of candidate |
| `email` | VarChar(255) | REQUIRED, UNIQUE, INDEXED | Email for contact & deduplication |
| `phone` | VarChar(20) | OPTIONAL | Phone number |
| `address` | Text | OPTIONAL | Physical address |
| `cvFilePath` | VarChar(500) | OPTIONAL, INDEXED | Path/URL to CV file |
| `status` | CandidateStatus | DEFAULT: PENDING | Recruitment stage |
| `createdAt` | DateTime | AUTO | Record creation timestamp |
| `updatedAt` | DateTime | AUTO | Last update timestamp |

**Indexes:**
- `email` (UNIQUE) – Fast candidate lookup by email
- `createdAt` – Efficient date-range queries
- `status` – Filter by recruitment stage

**Relations:**
- `education`: One-to-many with Education model
- `experience`: One-to-many with Experience model

---

### 2. **Education Model**

Represents a candidate's educational background.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `candidateId` | UUID | REQUIRED, FOREIGN KEY | Reference to Candidate |
| `institution` | VarChar(255) | REQUIRED | School/University name |
| `degree` | VarChar(100) | REQUIRED | Degree type (e.g., "BS", "MBA") |
| `fieldOfStudy` | VarChar(100) | REQUIRED | Major/Field |
| `startDate` | DateTime | OPTIONAL | Enrollment date |
| `endDate` | DateTime | OPTIONAL | Graduation date |
| `description` | Text | OPTIONAL | Additional notes, achievements |
| `createdAt` | DateTime | AUTO | Record creation timestamp |
| `updatedAt` | DateTime | AUTO | Last update timestamp |

**Indexes:**
- `candidateId` – Fast lookup of candidate's education
- `createdAt` – Audit trail queries

**Constraints:**
- `onDelete: Cascade` – Deleting candidate removes all education records

---

### 3. **Experience Model**

Represents a candidate's work experience.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `candidateId` | UUID | REQUIRED, FOREIGN KEY | Reference to Candidate |
| `companyName` | VarChar(255) | REQUIRED | Employer name |
| `jobTitle` | VarChar(100) | REQUIRED | Job position |
| `startDate` | DateTime | REQUIRED | Employment start date |
| `endDate` | DateTime | OPTIONAL | Employment end date (null if current) |
| `description` | Text | OPTIONAL | Job responsibilities, achievements |
| `isCurrent` | Boolean | DEFAULT: false | Currently employed |
| `createdAt` | DateTime | AUTO | Record creation timestamp |
| `updatedAt` | DateTime | AUTO | Last update timestamp |

**Indexes:**
- `candidateId` – Fast lookup of candidate's experience
- `createdAt` – Audit trail queries

**Constraints:**
- `onDelete: Cascade` – Deleting candidate removes all experience records

---

### 4. **CandidateStatus Enum**

Defines recruitment pipeline stages.

```
PENDING      → Candidate just added, not yet reviewed
REVIEWED     → Recruiter has reviewed the profile
SHORTLISTED → Passed initial screening
REJECTED     → Did not meet requirements
HIRED        → Successfully hired
```

---

## Type Definitions

All TypeScript interfaces are in `backend/src/types/index.ts`:

### Request/Response Types

```typescript
// Creating a candidate
CandidateCreatePayload {
  firstName: string
  lastName: string
  email: string
  phone?: string
  address?: string
  cvFilePath?: string
}

// Candidate in API response
CandidateResponse {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  address: string | null
  cvFilePath: string | null
  status: CandidateStatus
  education?: EducationResponse[]
  experience?: ExperienceResponse[]
  createdAt: Date
  updatedAt: Date
}

// Similar types exist for Education and Experience
```

See `backend/src/types/index.ts` for complete type definitions.

---

## Setup & Migration Guide

### Step 1: Environment Setup

Ensure `.env` file is configured:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/ats_db"
```

### Step 2: Install Dependencies

```bash
cd backend
npm install
```

### Step 3: Generate Migration

Run Prisma migration to create database tables:

```bash
npm run prisma:migrate
```

**Prompts:**
- "Enter migration name: `init_candidate_schema`" (or similar)
- Prisma will create `backend/prisma/migrations/` directory with migration SQL

**What it does:**
- Creates `Candidate`, `Education`, `Experience` tables
- Creates indexes on `email`, `createdAt`, `status`, `candidateId`
- Creates `CandidateStatus` enum type
- Sets up foreign key relationships

### Step 4: Generate Prisma Client

```bash
npm run prisma:generate
```

This generates TypeScript types and client from schema.

### Step 5: Seed Database (Optional)

```bash
npm run prisma:seed
```

This populates the database with test data:
- 1 test user (recruiter)
- 3 candidate profiles with education and experience
- Useful for development and testing

### Step 6: Verify Setup

```bash
npm run prisma:studio
```

Opens interactive Prisma Studio at `http://localhost:5555` to inspect database.

---

## Seed Data

Seed script (`backend/prisma/seed.ts`) creates:

**Test User:**
- Email: `recruiter@ats.com`
- Name: `John Recruiter`

**Test Candidates:**

1. **Alice Johnson** (Status: PENDING)
   - Email: `alice.johnson@example.com`
   - Education: BS Computer Science, Stanford (2016-2020)
   - Experience: Senior Software Engineer, Tech Innovations Inc (2022-current)

2. **Bob Smith** (Status: REVIEWED)
   - Email: `bob.smith@example.com`
   - Education: MS Data Science (MIT), BS Mathematics (Berkeley)
   - Experience: Data Scientist, Data Analytics Corp (2020-current)

3. **Carol Williams** (Status: REJECTED)
   - Email: `carol.williams@example.com`
   - Minimal profile for testing different statuses

**Reset Database:**

To clear seed data and start fresh:

```bash
npm run db:reset
```

⚠️ **Warning:** This command drops all tables and re-runs migrations + seed.

---

## Query Examples

### Using Prisma Client

```typescript
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// Find candidate by email with all relations
const candidate = await prisma.candidate.findUnique({
  where: { email: 'alice.johnson@example.com' },
  include: {
    education: true,
    experience: true,
  },
});

// Find all PENDING candidates ordered by creation date
const pending = await prisma.candidate.findMany({
  where: { status: 'PENDING' },
  orderBy: { createdAt: 'desc' },
  take: 10,
});

// Find candidates who studied Computer Science
const csGraduates = await prisma.candidate.findMany({
  where: {
    education: {
      some: {
        fieldOfStudy: {
          contains: 'Computer Science',
        },
      },
    },
  },
  include: {
    education: {
      where: { fieldOfStudy: { contains: 'Computer Science' } },
    },
  },
});

// Create candidate with education and experience
const newCandidate = await prisma.candidate.create({
  data: {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe@example.com',
    phone: '+1-555-9999',
    status: 'PENDING',
    education: {
      create: [
        {
          institution: 'Harvard University',
          degree: 'MBA',
          fieldOfStudy: 'Business Administration',
          startDate: new Date('2020-09-01'),
          endDate: new Date('2022-05-31'),
        },
      ],
    },
    experience: {
      create: [
        {
          companyName: 'Google',
          jobTitle: 'Product Manager',
          startDate: new Date('2022-06-15'),
          isCurrent: true,
        },
      ],
    },
  },
  include: {
    education: true,
    experience: true,
  },
});

// Update candidate status
const updated = await prisma.candidate.update({
  where: { id: 'candidate-id' },
  data: { status: 'SHORTLISTED' },
});

// Delete candidate (cascades to education/experience)
await prisma.candidate.delete({
  where: { id: 'candidate-id' },
});
```

---

## Performance Considerations

### 1. **Indexes**

Current indexes ensure O(1) or O(log n) lookups:

| Field | Type | Use Case |
|-------|------|----------|
| `email` | UNIQUE | Single candidate lookup, prevent duplicates |
| `createdAt` | Range | Sorting, filtering by date |
| `status` | Regular | Pipeline filtering ("find all PENDING") |
| `candidateId` | Foreign Key | Join operations |

### 2. **Query Optimization**

**Good Practice:**
```typescript
// ✅ Efficient: Only fetch needed relations
const candidate = await prisma.candidate.findUnique({
  where: { email },
  include: { education: true }, // Only education, not experience
});
```

**Bad Practice:**
```typescript
// ❌ Inefficient: Fetching unnecessary data
const candidate = await prisma.candidate.findUnique({
  where: { email },
  include: { education: true, experience: true }, // Fetch all if only need email
});
```

### 3. **Pagination**

For large result sets:

```typescript
const page = 1;
const pageSize = 20;

const candidates = await prisma.candidate.findMany({
  skip: (page - 1) * pageSize,
  take: pageSize,
  orderBy: { createdAt: 'desc' },
});

const total = await prisma.candidate.count();
```

### 4. **Batch Operations**

```typescript
// Batch update status
const updated = await prisma.candidate.updateMany({
  where: { status: 'PENDING' },
  data: { status: 'REVIEWED' },
});
```

---

## Future Enhancements

### Phase 2 Potential Features

1. **Skills Model**
   - Track candidate technical/soft skills
   - Enable skill-based job matching
   - Support skill ratings/endorsements

2. **Job Positions Model**
   - Link candidates to job openings
   - Track application history
   - Store application date, status, notes

3. **Interview Model**
   - Schedule interviews
   - Store interview results
   - Track feedback from interviewers

4. **File Management**
   - Replace `cvFilePath` string with File model
   - Support multiple document types
   - Track upload dates, versions

5. **Audit Logging**
   - Create AuditLog model
   - Track all candidate profile changes
   - Store user who made changes

6. **Full-Text Search**
   - Enable PostgreSQL full-text search on candidate profiles
   - Fast search across name, email, experience

### Schema Modifications

When adding new models:

1. Update `backend/prisma/schema.prisma`
2. Create new migration: `npm run prisma:migrate`
3. Update types in `backend/src/types/index.ts`
4. Update seed script if needed
5. Add appropriate indexes for query fields

---

## Troubleshooting

### Migration Issues

**Problem:** Migration fails with "relation already exists"
```bash
npm run db:reset
```

**Problem:** Changes not reflected in Prisma Client
```bash
npm run prisma:generate
```

### Database Connection

**Problem:** Cannot connect to PostgreSQL
- Verify `.env` DATABASE_URL
- Check PostgreSQL is running
- Verify username/password/database name

**Test Connection:**
```bash
npx prisma db execute --stdin < /dev/null
```

---

## References

- [Prisma Documentation](https://www.prisma.io/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [AGENTS.md](../AGENTS.md) - Project standards & conventions
