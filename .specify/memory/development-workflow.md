# Development Workflow

Reference: `constitution.md` → Phase 1 Development; `AGENTS.md` → Architecture

---

## Local Development Setup

### Prerequisites

- Node.js 18+ (check: `node --version`)
- Docker installed and running (`docker --version`)
- Git

### Initial Setup (One-Time)

```bash
# 1. Clone repository
git clone <repo> && cd lti

# 2. Install dependencies (backend)
cd backend && npm install
cd ..

# 3. Install dependencies (frontend)
cd frontend && npm install
cd ..

# 4. Start PostgreSQL in Docker
docker-compose up -d

# 5. Verify PostgreSQL is running
docker ps  # Should show postgres container

# 6. Generate Prisma client
cd backend && npx prisma generate
cd ..

# 7. Create initial database schema
cd backend && npx prisma migrate dev
cd ..
```

### Daily Development (After Setup)

**Terminal 1 – Backend**:
```bash
cd backend
npm run dev
# Output: Server running at http://localhost:3010
```

**Terminal 2 – Frontend**:
```bash
cd frontend
npm start
# Output: App running at http://localhost:3000
```

**Terminal 3 – Docker monitoring** (optional):
```bash
docker-compose logs -f postgres
```

---

## Building & Testing

### Backend

```bash
cd backend

# Compile TypeScript
npm run build
# Creates: backend/dist/

# Run compiled version
npm run start

# Run tests
npm run test

# Run tests with coverage
npm run test -- --coverage

# Lint code
npm run lint

# Format code
npx prettier --write "src/**"
```

### Frontend

```bash
cd frontend

# Production build
npm run build
# Creates: frontend/build/

# Run tests
npm test

# Format code
npx prettier --write "src/**"
```

---

## Docker Management

```bash
# Start all services (PostgreSQL)
docker-compose up -d

# Stop all services
docker-compose down

# View running services
docker-compose ps

# View logs
docker-compose logs -f postgres

# Stop specific service
docker-compose stop postgres

# Clean up (remove volumes)
docker-compose down -v
```

**Note**: `-v` flag removes data volumes. Use with care!

---

## Database Migrations

### Create a New Migration

```bash
cd backend

# 1. Edit schema.prisma
# 2. Run Prisma migrate
npx prisma migrate dev --name "describe_your_change"

# Example:
npx prisma migrate dev --name "add_job_status_field"

# Prisma will:
# - Create migration file
# - Apply to local database
# - Regenerate Prisma client
```

### Explore Database

```bash
cd backend

# Open Prisma Studio (visual database explorer)
npx prisma studio
# Opens: http://localhost:5555
```

### Apply Migrations (After Pull)

```bash
cd backend

# If new migrations exist from teammates:
npx prisma migrate deploy

# This applies pending migrations to your local database
```

---

## Git Workflow (Phase 1)

### Branch Naming

- `feature/job-creation` – New feature
- `fix/form-validation` – Bug fix
- `docs/api-guide` – Documentation
- `refactor/error-handling` – Refactoring

### Commit Conventions

Use Conventional Commits style:

```
feat: add job creation endpoint
fix: handle null applicant name
docs: update API documentation
test: add integration tests for applicants
refactor: simplify error middleware
```

### Before Pushing

```bash
# 1. Run tests locally
npm run test

# 2. Build backend & frontend
cd backend && npm run build
cd ../frontend && npm run build

# 3. Lint code
npm run lint

# 4. Push only when green
git push origin feature/your-feature
```

### Pull Request Requirements

- ✅ Tests passing
- ✅ Code linted (no warnings)
- ✅ At least one approval
- ✅ No merge conflicts
- ✅ Commit message is clear

---

## Troubleshooting

### "npm install fails"

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### "Port 3000 or 3010 already in use"

```bash
# Kill process using port (macOS/Linux)
lsof -i :3000  # Find what's using port 3000
kill -9 <PID>

# Or restart terminal
```

### "PostgreSQL connection error"

```bash
# Check if Docker is running
docker ps

# Restart PostgreSQL
docker-compose down
docker-compose up -d

# Verify connection
docker exec lti-postgres psql -U postgres -d lti_db -c "SELECT 1;"
```

### "Prisma migration fails"

```bash
# Ensure .env points to correct DATABASE_URL
cat backend/.env | grep DATABASE_URL

# Reset local database (CAUTION: deletes all data)
cd backend
npx prisma migrate reset
```

### "Frontend doesn't connect to backend"

```bash
# Verify backend is running
curl http://localhost:3010/api/jobs

# Check frontend .env.local
cat frontend/.env.local | grep REACT_APP_API_URL

# Should show: http://localhost:3010/api
```

---

## Environment Variables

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

**Note**: Never commit `.env` or `.env.local`. Use `.env.example` instead.

---

## Quick Command Reference

```bash
# Backend startup
cd backend && npm run dev

# Frontend startup
cd frontend && npm start

# Tests (backend)
cd backend && npm test

# Tests (frontend)
cd frontend && npm test

# Build (production)
cd backend && npm run build
cd ../frontend && npm run build

# Docker
docker-compose up -d      # Start
docker-compose down       # Stop
docker-compose ps         # Status

# Prisma
npx prisma migrate dev    # Create migration
npx prisma studio        # Open explorer
npx prisma generate      # Regenerate client

# Linting & formatting
npm run lint
npx prettier --write "src/**"
```

---

**Last Updated**: May 3, 2026
