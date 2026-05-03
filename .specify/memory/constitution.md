# LTI - Talent Tracking System | Project Constitution

## Vision & Mission

**LTI (Talent Tracking System)** is a multi-phase Applicant Tracking System (ATS) designed to streamline talent acquisition and applicant management. While the long-term vision includes job creation, publishing, application management, screening, interviews, and selection, this project follows a **deliberate, phase-based approach**—each phase delivers meaningful value and informs the next.

---

## Core Principles

### I. Phase-Driven Development
- **Scope clarity first**: Every feature belongs to a well-defined phase; no ambiguous "nice-to-haves"
- **Phase 1 is self-contained**: The MVP delivers value without requiring later phases to be designed now
- **Defer uncertainty**: Architectural decisions for Phase 2+ are postponed until Phase 1 proves the model
- **Learn as we build**: Each phase incorporates learnings from the previous one

### II. Simplicity Over Perfection
- **Start small, stay focused**: Solve the real problem for Phase 1, not imagined future problems
- **No premature abstraction**: Code patterns emerge from repetition, not speculation
- **Clear, not clever**: Prefer readable code and straightforward APIs over architecturally impressive solutions
- **YAGNI principle**: If Phase 1 doesn't need it, it's not built yet

### III. Test-Driven Confidence (NON-NEGOTIABLE)
- **Tests written first**: Specifications are verified through test code before implementation
- **Meaningful coverage**: Tests protect against real regressions, not just line coverage metrics
- **Integration over unit focus**: Prioritize end-to-end and API contract tests for Phase 1 features
- **Refactor with safety**: Tests enable confident code evolution without fear of breaking change

### IV. Pragmatic TypeScript Standards
- **Strong typing where it matters**: Use TypeScript for data contracts and API boundaries
- **Type flexibility for rapid iteration**: Allow `any` during exploration; solidify types during stabilization
- **Consistent across layers**: Frontend and backend follow aligned naming and structure conventions
- **References in AGENTS.md**: Specific tech stack versions and code patterns live there

### V. Integration is King
- **Frontend ↔ Backend contract tests**: API changes are caught immediately, not in QA
- **Database schema stability**: Prisma migrations are versioned; breaking schema changes require version planning
- **Docker-first local development**: All developers run PostgreSQL consistently; no "works on my machine"
- **Dataflow clarity**: Every request/mutation path is traceable and testable
