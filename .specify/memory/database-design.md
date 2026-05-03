# Database Design & Prisma Conventions

Reference: `constitution.md` → Phase 1 Scope; `AGENTS.md` → Architecture overview

---

## Schema Patterns

### Always Include Timestamps

Every transactional model must include audit timestamps:

```prisma
model Entity {
  id        Int       @id @default(autoincrement())
  // fields
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}
```

### Naming Conventions

- **Model names**: PascalCase (e.g., `Job`, `Applicant`, `Application`)
- **Field names**: camelCase (e.g., `createdAt`, `updatedAt`)
- **Relations**: camelCase, singular for one-to-one, plural for one-to-many
- **Timestamps**: Always `createdAt` and `updatedAt` on transactional models

### Relations (Phase 1: One-to-Many)

```prisma
// One Job → Many Applications
model Job {
  id           Int
  applications Application[]  // plural, one-to-many
}

model Application {
  id    Int
  jobId Int
  job   Job @relation(fields: [jobId], references: [id])
}
```

### Unique Constraints

```prisma
// Email must be globally unique
model Applicant {
  id    Int    @id @default(autoincrement())
  email String @unique
}

// Prevent duplicate applications for same job+applicant
model Application {
  jobId       Int
  applicantId Int
  @@unique([jobId, applicantId])
}
```

### Default Values

```prisma
// Status defaults to pending
model Application {
  status String @default("pending")
}
```

---

## Phase 1 Example Models

```prisma
model Job {
  id        Int     @id @default(autoincrement())
  title     String
  description String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  applications Application[]
}

model Applicant {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String
  applications Application[]
}

model Application {
  id        Int     @id @default(autoincrement())
  jobId     Int
  applicantId Int
  status    String @default("pending") // pending, reviewed, rejected, selected
  job       Job     @relation(fields: [jobId], references: [id])
  applicant Applicant @relation(fields: [applicantId], references: [id])
  @@unique([jobId, applicantId])
}
```

---

## Migration Workflow

### After Schema Change

```bash
cd backend

# 1. Update schema.prisma
# 2. Generate migration
npx prisma migrate dev --name "describe_change"

# 3. Verify migration created in prisma/migrations/
# 4. Test locally
npm run test

# 5. On deployment
npx prisma migrate deploy
```

### Rollback (Development Only)

```bash
npx prisma migrate resolve --rolled-back <migration_name>
```

---

## Troubleshooting

**Q: Schema change but migration not detected?**
A: Run `npx prisma migrate dev` from `backend/` directory. Ensure `.env` points to correct `DATABASE_URL`.

**Q: How do I explore the database?**
A: `npx prisma studio` opens a visual DB explorer at `http://localhost:5555`

**Q: Adding a new field to existing model?**
A: Update `schema.prisma`, then `npx prisma migrate dev --name "add_field_name"`. Prisma infers the migration.

---

**Last Updated**: May 3, 2026
