# Prisma schema — ATS candidates (MVP)

This folder defines the PostgreSQL schema for **candidates**, **education**, and **work experience** using Prisma 5.

## Models

| Model | Purpose |
|--------|---------|
| **Candidate** | Core applicant: name, unique email, optional phone/address/CV path, workflow **status**, timestamps (`UUID` primary key). |
| **Education** | One-to-many child of `Candidate`: institution, degree, field of study, optional dates and notes; cascades on candidate delete. |
| **Experience** | One-to-many child of `Candidate`: company, title, date range, current flag, optional description; cascades on candidate delete. |
| **User** | Minimal placeholder for system users (recruiters); unrelated to candidates in MVP. |

## Enum: `CandidateStatus`

`PENDING` → `REVIEWED` → terminal `REJECTED` or `HIRED`. Default on create: `PENDING`.

## Scalability choice: education / experience

Structured **relations** (`Education`, `Experience`) are used instead of JSON arrays so you can query, index, and evolve fields per row without migrating a blob column.

## Indexes

- **Email**: enforced unique (`@unique` → unique index in PostgreSQL).
- **`createdAt`**: non-unique index on `Candidate` for recent-first listings.
- **`status`**: index for filtering by pipeline state.
- **`candidateId`**: indexes on child tables for joins by candidate.

## Email validation

Prisma stores `email` as `VarChar(255)` with uniqueness. **Format** validation (e.g. RFC-oriented regex) belongs in the API / DTO layer before `create`/`update`.

## TypeScript types

- Generated client: `@prisma/client` (`Candidate`, `Education`, `Experience`, `CandidateStatus`).
- Shared API DTOs: `backend/src/types/index.ts` (re-exports Prisma types + request/response shapes).

## Commands

```bash
cd backend
npx prisma generate
npx prisma migrate dev   # applies pending migrations (needs DATABASE_URL + running Postgres)
npx prisma db seed
npx prisma studio
```

See repository root / AGENTS.md for full workflow.

## Initial migration

The folder `migrations/20260503120000_init_candidate_schema/` contains the **baseline SQL** for `User`, `Candidate`, `Education`, and `Experience`. It was produced with `prisma migrate diff --from-empty --to-schema-datamodel` so it matches `schema.prisma` exactly when a database was not available during authoring.

After Postgres is up and `DATABASE_URL` is valid, run:

```bash
npx prisma migrate dev
```

That applies pending migrations and refreshes the Prisma Client. If your `.env` uses `${DB_USER}`-style interpolation, ensure your loader expands it (Prisma’s default `dotenv` often does **not**); use a single resolved URL string for reliability.
