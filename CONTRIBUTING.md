# Contributing to CLYORA

Thank you for your interest in contributing to **CLYORA — Employee Onboarding Orchestrator**. We welcome bug reports, architectural improvements, statutory jurisdiction templates, AI guardrail evaluations, and documentation updates.

---

## Table of Contents
- [Code of Conduct & Data Hygiene](#code-of-conduct--data-hygiene)
- [Development Setup](#development-setup)
- [Architecture & Guardrail Rules](#architecture--guardrail-rules)
- [Required Verification Checks](#required-verification-checks)
- [Pull Request Process](#pull-request-process)
- [Reporting Security Issues](#reporting-security-issues)

---

## Code of Conduct & Data Hygiene
Be respectful and constructive in all issues, reviews, and discussions.

**Strict Privacy & Security Rule:**
- **Never** include real employee PII, production credentials, JWT secrets, OIDC client secrets, API keys, `.env` files, or private company policy documents in issues, commits, or pull requests.
- Always use synthetic sample identities (e.g., `asha.hr@clyora`, `priya.dev@clyora`) and illustrative policy fixtures.

---

## Development Setup

### Prerequisites
- **Node.js**: v22 LTS or newer
- **npm**: v10 or newer
- **Docker Desktop**: Required for local PostgreSQL 16 (`pgvector`) and optional Keycloak 26

### 1. Fork & Clone
```bash
git clone https://github.com/LakshmiDeepak27/Employee-Onboarding.git
cd Employee-Onboarding
```

### 2. Configure Local Profile
For rapid local development without Keycloak:
```bash
npm run profile:standalone
```
Or, for full Keycloak OIDC + PKCE testing:
```bash
npm run profile:keycloak
docker compose --profile local-identity up -d
```

### 3. Install, Migrate & Seed
```bash
docker compose up -d db
npm run setup
npm run db:seed:presentation
```

### 4. Start API & Web Together
```bash
npm run dev
```
- Web app: `http://localhost:5173`
- API server: `http://localhost:4000`
- Swagger / OpenAPI UI: `http://localhost:4000/docs`

---

## Architecture & Guardrail Rules

When modifying core packages, follow these project invariants:
1. **Shared Contracts First (`packages/contracts`):** Define API request/response shapes and closed vocabularies using Zod in `@eo/contracts`.
2. **OpenAPI Spec Sync (`docs/openapi.json`):** Whenever you add or update an API route or contract schema, regenerate the OpenAPI document:
   ```bash
   npm run openapi
   ```
3. **Preserve the "AI Cannot" Safety Boundary:** AI agents and MCP tools may propose tasks or query grounded policies, but must **never** bypass the 8-Stage Deterministic Validator Chain (`V1–V8`), assign RBAC roles, escalate scopes, or auto-approve HR checkpoints.
4. **Database-Mastered RBAC:** Authorization roles and data scopes (`SELF`, `REPORTS`, `DEPARTMENT`, `ORG`) are enforced server-side from PostgreSQL. Never trust raw identity-provider group claims for permissions.

---

## Required Verification Checks

Before opening a pull request, run the full verification pipeline (matching GitHub Actions CI):

```bash
npm run verify
```

This runs:
1. `npm run typecheck` — TypeScript project build across `@eo/contracts`, `@eo/api`, and `@eo/web`
2. `npm run lint` — ESLint checks across `apps/` and `packages/`
3. `npm run openapi:check` — Ensures `docs/openapi.json` matches `@eo/contracts`
4. `npm test` — Vitest unit & integration suites
5. `npm run build` — Generates Prisma Client and compiles all workspaces

If your change affects the AI synthesis agent, RAG pipeline, or validator gates (`V1–V8`), also run the benchmark harness:
```bash
npm run eval
```

If you modify MCP tools (`apps/api/src/mcp/server.ts` or `apps/api/src/routes/mcp.ts`), verify both stdio (`npm run mcp`) and HTTP endpoints (`/api/v1/mcp/tools`).

---

## Pull Request Process

1. **Create a topic branch** from `main` (e.g., `feat/eu-gdpr-statutory-pack`, `fix/gate-v5-cycle-message`).
2. **Keep PRs focused** on a single feature, fix, or documentation update.
3. **Include tests** for new endpoints, RBAC permissions, validator rules, or orchestration behaviors.
4. **Update documentation** (`README.md`, `ROADMAP.md`, or `docs/`) when adding scripts, endpoints, or configuration flags.
5. Link the relevant GitHub Issue in your PR description (`Closes #<issue-number>`).

---

## Reporting Security Issues

Do **not** open public GitHub issues for security vulnerabilities, authentication bypasses, or privilege-escalation findings. Contact the repository maintainer directly via GitHub with reproduction details and avoid sharing any sensitive data.
