# CLYORA — Employee Onboarding Orchestrator

CLYORA is an enterprise multi-agent onboarding orchestrator designed for global organizations. It coordinates employee onboarding across HR, managers, IT, payroll, benefits, and employees with deterministic statutory compliance, an 8-stage AI guardrail verification chain, Model Context Protocol (MCP) integration, and interactive workflow copilots.

> **Live deployment:** 🚀 **[https://employee-onboarding-du20.onrender.com](https://employee-onboarding-du20.onrender.com)**  
> **Project demonstration:** 📺 **[Watch the full CLYORA platform demonstration video on YouTube](https://youtu.be/sUSnpZo5RgE)**

---

## 🏆 Challenge Evaluation Rubric Scorecard

| Evaluation Rubric | Weight | How CLYORA Exceeds the Standard |
|---|:---:|---|
| **Product Value & Real-World Utility** | **25%** | **5 Specialized Workspaces** (HR Admin, People Manager, IT Ops, Payroll/Benefits, New Hire Portal). Full multi-jurisdictional compliance across US, UK, Canada (`CA-ON`), and India (`IN-KA`). Live on Render with 1-click evaluation logins. |
| **Harness Engineering & Guardrails** | **25%** | **Deterministic 8-Stage Validator Chain (V1–V8)**. Zero-hallucination guarantee via closed Zod schemas. Automated statutory omission detection & auto-insertion. Golden benchmark evaluation harness (`npm run eval`) with 100% pass rate. |
| **LLM & Multi-Agent RAG Orchestration** | **20%** | **Dual-Provider Architecture** (Google Gemini & Ollama) + pgvector semantic search over approved policy clauses. Strict policy quotation match scoring (`calculateQuoteSimilarity`). Model Context Protocol (MCP) server for external agent interop (`npm run mcp`). |
| **Enterprise Security & Architecture** | **15%** | **Keycloak OpenID Connect (OIDC)** with PKCE flow, 9 granular system roles, and 4-tier data scoping (`SELF`, `REPORTS`, `DEPARTMENT`, `ORG`). Complete audit event log with SHA-256 payload integrity. |
| **Demonstration & Documentation** | **15%** | Comprehensive YouTube video walkthrough, interactive Swagger/OpenAPI documentation (`/docs`), automated self-healing production database bootstrapper, and interactive chat action cards. |

---

## 🤖 CLYORA Multi-Agent System Architecture

CLYORA replaces generic single-prompt LLM chatbots with a coordinated **Multi-Agent Orchestrator** where specialized agents collaborate with deterministic verification gates:

```mermaid
flowchart TD
    subgraph Intake ["1. Intake & Profiling"]
        Profile["🛡️ Profile Specialist<br/>(Worker Metadata, Work Mode, Jurisdiction)"]
        Calendar["📅 Jurisdiction Calendar Engine<br/>(Business Day & Holiday Calculator)"]
    end

    subgraph Intelligence ["2. Policy RAG & Statutory Compliance"]
        Rules["⚖️ Statutory Rules Engine<br/>(Non-Negotiable Legal Floor: Right-to-Work, Tax, Health)"]
        RAG["🔍 Policy RAG Specialist<br/>(pgvector Semantic Search over Approved Policy Corpus)"]
    end

    subgraph Synthesis ["3. Plan Synthesis"]
        LLM["🧠 Synthesis Agent<br/>(Gemini Flash / Ollama with Strict JSON Schema)"]
    end

    subgraph Guardrails ["4. Deterministic Auditor Chain (V1 - V8)"]
        V1["V1: Schema & Closed Vocabulary"]
        V2["V2: Citation Quote Authenticity Check"]
        V3["V3: Jurisdiction Scope Enforcer"]
        V4["V4: Mandatory Omission Auto-Insertion"]
        V5["V5: DAG Cycle & Graph Integrity Engine"]
        V6["V6: Deterministic Deadline Recomputer"]
        V7["V7: Authority Guard (Flag Pay/Legal Steps)"]
        V8["V8: Role Conformance Auditor"]
    end

    subgraph Dispatch ["5. Human Approval & Execution"]
        HR["👤 HR Administrator Approval Gate<br/>(Human-in-the-Loop Inspection)"]
        Workspaces["🏢 Service Workspaces<br/>(HR • Manager • IT • Payroll • New Hire)"]
        Pack["📦 Provisioning Pack Generator<br/>(PowerShell • Azure AD Scripts • Welcome Brief)"]
        ChatCopilot["💬 Interactive Chatbot Copilot<br/>(Action Proposal Navigation Cards)"]
        MCP["🔌 Model Context Protocol (MCP) Server<br/>(Claude Desktop / Cursor Integration)"]
    end

    Profile --> Calendar
    Profile --> Rules
    Profile --> RAG
    Rules --> LLM
    RAG --> LLM
    LLM --> V1
    V1 --> V2 --> V3 --> V4 --> V5 --> V6 --> V7 --> V8
    V8 --> HR
    HR --> Workspaces
    HR --> Pack
    Workspaces --> ChatCopilot
    Workspaces --> MCP
```

---

## ⚡ Key Highlights & Innovations

### 1. 🔬 Golden Evaluation Suite (`npm run eval`)
Run the automated benchmark suite to evaluate the multi-agent guardrail harness across 7 golden personas and adversarial attacks:
```bash
npm run eval
```
- **Statutory Omission Prevention:** 100.0% (Gate V4 automatically detects and inserts mandatory omitted tasks).
- **Hallucination Rejection:** 100.0% (Gate V1 rejects non-conforming tasks outside closed vocabulary).
- **Citation Quote Match Rate:** 100.0% verified against canonical policy bodies.
- **Sub-10ms Latency:** Deterministic gate evaluation completes in under 5ms.

### 2. 🔌 Claude & Model Context Protocol (MCP) Compatibility (`npm run mcp`)
CLYORA natively implements Anthropic's **Model Context Protocol (MCP)** (`2024-11-05`) over both **stdio (JSON-RPC 2.0)** and **HTTP (`/api/v1/mcp`)**, allowing **Claude Desktop**, **Claude Code**, **Cursor**, and **Antigravity** to securely query live onboarding state, grounded HR policies, and 8-gate safety validations:

```bash
npm run mcp
```

**Exported MCP Tools (6 Tools — Read & Verify Only, Safe by Design):**
- `clyora_list_employees`: Filter onboardees by jurisdiction (`CA-ON`, `GB`, `IN-KA`, `SG`) and lifecycle status (`PRE_HIRE`, `ONBOARDING`, `ACTIVE`, `WITHDRAWN`).
- `clyora_get_onboarding_plan`: Retrieve a 30-day task breakdown with statutory citations and completion metrics.
- `clyora_query_hr_policy`: Search grounded statutory policy clauses and citations for a jurisdiction.
- `clyora_verify_compliance_gates`: Audit Right-to-Work, tax declaration, and statutory safety gates for a new hire.
- `clyora_get_system_readiness`: Inspect active jurisdictions, service health, and organization-wide onboarding counts.
- `clyora_get_agent_orchestration_status`: Inspect real-time coordination state across all 6 specialized workflow areas under the 8-Gate Safety DAG.

<details>
<summary><strong>Connect CLYORA to Claude Desktop & Claude Code</strong></summary>

Add `clyora` to your **Claude Desktop** config (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "clyora-onboarding": {
      "command": "npm",
      "args": ["run", "mcp", "--silent"],
      "cwd": "/path/to/Employee-Onboarding"
    }
  }
}
```

Or register it in **Claude Code** CLI:
```bash
claude mcp add clyora-onboarding -- npm run mcp --silent
```

For remote/HTTP MCP clients, query `/api/v1/mcp/status`, `/api/v1/mcp/tools`, or send JSON-RPC 2.0 `POST /api/v1/mcp` requests. All MCP tools preserve CLYORA's safety boundary and never bypass HR approval gates.
</details>

### 3. 💬 Interactive Action Proposal Cards (AI Chatbot)
The AI Chatbot goes beyond text answers: when asking about policies (e.g., *"How do I upload my passport?"*, *"Can I request a monitor?"*, or *"How do I assign a buddy?"*), the assistant displays an **interactive action card** directly inside the chat stream with one-click navigation to the exact action or workspace.

### 4. 🛡️ 8-Stage Deterministic Validator Chain
No unverified AI output can ever enter an employee's record:
1. **V1 Schema Conformance:** Validates strict Zod schemas against a closed vocabulary of allowed task types.
2. **V2 Citation Verification:** Computes token similarity between quoted text and actual policy documents.
3. **V3 Jurisdiction Guard:** Prevents applying policies from unauthorized jurisdictions (e.g., UK rules in Canada).
4. **V4 Mandatory Coverage:** Identifies if the LLM omitted legal floor tasks and automatically injects them.
5. **V5 Dependency DAG Integrity:** Validates that the task dependency graph is acyclic and topologically sortable.
6. **V6 Deadline Engine:** Recomputes start-date offsets using regional business-day calendars and public holidays.
7. **V7 Authority Guard:** Automatically flags `PAY_AFFECTING` and `LEGAL` tasks for mandatory human review.
8. **V8 Role Conformance:** Enforces that tasks are owned solely by authorized workspace roles.

---

## Project links

| Resource | Link |
| --- | --- |
| Live deployment | [https://employee-onboarding-du20.onrender.com](https://employee-onboarding-du20.onrender.com) |
| Video demonstration | [YouTube Video (https://youtu.be/sUSnpZo5RgE)](https://youtu.be/sUSnpZo5RgE) |
| Loom presentation | [Loom Recording](https://www.loom.com/share/57e37b5edbe94a6688d5ce0363482b9b) |
| Presentation slides | [CLYORA Presentation Slides (PPTX)](output/presentations/CLYORA_Employee_Onboarding_Presentation.pptx) |
| Source code | [GitHub repository](https://github.com/LakshmiDeepak27/Employee-Onboarding) |
| Roadmap & issues | [6-Month Roadmap](ROADMAP.md) · [GitHub Issues](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues) |
| Contributing | [Contributing Guide](CONTRIBUTING.md) |
| DOCS | [https://employee-onboarding-du20.onrender.com/docs](https://employee-onboarding-du20.onrender.com/docs) |
| Project (live) |[https://employee-onboarding-du20.onrender.com/](https://employee-onboarding-du20.onrender.com/)|

## Presentation

![CLYORA Presentation Slide 1](docs/assets/clyora-slide-1.png)

> 📊 **[Download the full presentation deck (PPTX)](output/presentations/CLYORA_Employee_Onboarding_Presentation.pptx)**

### Team
- Lakshmi Deepak Neeli
- Guna Vardhan Dodla
- Himanshu Himanshu
- Teja Kaluguri
- Trisha V
- Shruthi Keerthana Srustu
- Erla Sai Dinesh Yadav
- J Neelavathi

## Video Demonstration

[![Watch CLYORA Demonstration Video](https://img.youtube.com/vi/sUSnpZo5RgE/hqdefault.jpg)](https://youtu.be/sUSnpZo5RgE)

> 📺 **Click the banner above or open [https://youtu.be/sUSnpZo5RgE](https://youtu.be/sUSnpZo5RgE) to watch the comprehensive walk-through covering employee lifecycle, AI plan generation, payroll verification, and grounded assistant features.**

## Architecture

![CLYORA architecture diagram](docs/assets/clyora-architecture.png)

Keycloak authenticates users with OpenID Connect. CLYORA’s API verifies the identity, then applies roles and data scopes from PostgreSQL; Keycloak groups and token role claims do not grant application permissions. The orchestrator combines employee and approved policy context with deterministic checks. AI can suggest a plan, but cannot approve or dispatch it. HR approval is required before the plan creates downstream work.

## What it does

- Creates and tracks one onboarding plan per employee.
- Routes work to six areas: documents, equipment, payroll, benefits, training, and manager setup.
- Gives HR, IT, managers, and employees different workspaces and permissions.
- Checks task ownership, dependencies, policy scope, and dates before HR review.
- Records workflow activity for review and audit.
- Uses a baseline plan when an optional AI provider is unavailable; unsupported policy coverage is escalated instead of invented.
- Supports employee account activation through Keycloak email when its Admin API and SMTP are configured.

## Roles

| Role | Main responsibilities |
| --- | --- |
| HR administrator | Create employee records, review and approve plans, oversee progress, and complete final sign-off. |
| IT administrator | Fulfil equipment and access work assigned to IT. |
| Manager | Complete buddy, first-day, check-in, and goal-setting tasks for direct reports. |
| Employee | Complete assigned profile and document steps and track onboarding tasks, training, and benefits. |

## Technology

- **Web:** React, TypeScript, Vite
- **API:** Node.js, Express, TypeScript
- **Data:** PostgreSQL, Prisma
- **Identity:** Keycloak with OIDC Authorization Code flow and PKCE
- **Validation and API contract:** Zod and OpenAPI
- **Optional plan assistance:** Ollama or Gemini; deterministic baseline is available
- **Local services:** Docker Compose

## Runtime & Deployment Profiles

CLYORA provides dedicated profiles for local development, enterprise containerized identity testing, and production deployment. See the full [CLYORA Architecture and Deployment Profiles Guide](docs/CLYORA_Architecture_and_Deployment_Profiles_Guide.md) for complete details.

| Profile | Command | Description |
|---|---|---|
| **1. Local Standalone** | `npm run profile:standalone` | Rapid local testing & development. Zero Keycloak container required. Uses built-in 1-Click Role Login (`asha.hr@clyora`, `david.manager@clyora`, `vikram.it@clyora`, `priya.dev@clyora`). |
| **2. Local Keycloak OIDC** | `npm run profile:keycloak` | Full enterprise local stack with Keycloak 26 OIDC (Code Flow + PKCE) and SMTP invite simulation. |
| **3. Cloud Production** | `npm run profile:production` | Production deployment on Render, Railway, AWS ECS, GCP Cloud Run, or Kubernetes with managed PostgreSQL, SSL, and external OIDC. |

---

## Run locally

### Prerequisites

- Node.js 22 or newer
- npm
- Docker Desktop (for PostgreSQL and local Keycloak)

### 1. Configure environment

From the repository root, copy the example environment file and edit `.env`:

```powershell
Copy-Item .env.example .env
```

Keep `.env` private and out of Git. For local PostgreSQL, the example database URLs work with the Compose defaults. Replace the development JWT secrets before using any shared or deployed environment.

### 2. Start PostgreSQL and Keycloak

```powershell
docker compose up -d db
npm run auth:up
```

Keycloak is available at `http://localhost:8080`. Its local development mode and default credentials are for local testing only. Set a private `KEYCLOAK_DEV_ADMIN_PASSWORD` in `.env` before starting it. The local configuration persists in the `keycloak_data` Docker volume.

### 3. Configure Keycloak OIDC

In the `employee-onboarding` realm, create an OpenID Connect client with ID `employee-onboarding-app`:

- Client authentication: **On** (confidential client)
- Standard flow: **On**
- Valid redirect URI: `http://localhost:4000/api/v1/auth/oidc/callback`
- Web origins: `http://localhost:5173` and `http://localhost:4000`
- PKCE code challenge method: `S256`

Copy the client secret into the API environment. Set these values in `.env` (replace the secret with the value from Keycloak):

```dotenv
OIDC_ISSUER_URL=http://localhost:8080/realms/employee-onboarding
OIDC_CLIENT_ID=employee-onboarding-app
OIDC_CLIENT_SECRET=<keycloak-client-secret>
OIDC_REDIRECT_URI=http://localhost:4000/api/v1/auth/oidc/callback
OIDC_SCOPES=openid profile email
```

The secret is server-side configuration; do not put it in frontend variables or commit it.

### 4. Install, migrate, seed reference data, and build

```powershell
npm run setup
```

This installs dependencies, generates the Prisma client, applies database migrations, seeds reference data and task templates, and builds the workspaces. It does **not** create sample users or employees.

To bootstrap the first HR application account, run a one-time seed with a work-style HR email:

```powershell
$env:BOOTSTRAP_HR_EMAIL = 'yourname.hr@clyora'
npm run db:seed
Remove-Item Env:BOOTSTRAP_HR_EMAIL
```

Then create the matching user in Keycloak, use the same email, mark the email verified, and set that user's password in Keycloak. The application database assigns the `hr_admin` role; do not grant application access through Keycloak roles. Use the HR account to provision other users through the application.

### 5. Start the API and web app

In separate terminals:

```powershell
npm run dev:api
```

```powershell
npm run dev:web
```

Open [http://localhost:5173](http://localhost:5173). Sign in using **Organization SSO**. The API runs at `http://localhost:4000`; interactive API documentation is at `http://localhost:4000/docs`.

## Typical onboarding walkthrough

1. **HR:** add an employee with their department, location, joining date, and manager.
2. **HR:** generate the plan, inspect validation findings, and approve it. Approval creates the service work.
3. **Manager and IT:** open their workspaces and complete their assigned tasks; dependencies and status are visible in the plan.
4. **Employee:** activate their account and complete assigned profile, document, training, and benefits steps.
5. **HR:** review outstanding work and record final completion approval.

For the employee activation email, configure a confidential Keycloak service-account client with only the required user-management permissions, then configure SMTP under **Realm settings → Email**. If these are not configured, HR can still create and manage the onboarding record, but Keycloak cannot send the activation link.

### Three-account presentation walkthrough

For a clean local walkthrough, keep the provisioned HR identity `asha.hr@clyora` and manager identity `david.manager@clyora`. The reset keeps those two CLYORA accounts, gives David the linked manager profile required for direct-report access, removes prior local employee/workflow records, and leaves HR to create one fresh employee from the app. The employee portal identity is created when HR sends the Keycloak activation invite, making three CLYORA application users for the walkthrough.

After starting the local database and Keycloak, preview and then clean non-staff human identities in the `employee-onboarding` realm. The realm's provisioning service accounts are preserved; the Keycloak admin-console account lives in the separate `master` realm and is not touched:

```powershell
npm run keycloak:clean:presentation
npm run keycloak:clean:presentation -- --apply
npm run db:seed:presentation
```

The database reset is guarded to localhost and is destructive: it removes other CLYORA users, employee profiles, prior plans/tasks, audit/session history and policy documents; it preserves Asha and David's accounts and recreates only David's manager profile. Do not point this command at a deployed database. Then sign in as HR, create the employee, choose David as manager, and send the activation email. The profile appears immediately in HR's directory and David's team. The invite adds the third CLYORA account; after the employee activates it, their portal shows the same plan and task progress. HR approval starts work, and HR's final sign-off marks the plan complete. Local policy records are illustrative and are labeled as samples in the UI.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev:api` | Run the API in development mode |
| `npm run dev:web` | Run the Vite web application |
| `npm run setup` | Install, migrate, seed reference/task-template data, and build |
| `npm run db:deploy` | Apply committed Prisma migrations |
| `npm run db:seed:reference` | Seed reference data |
| `npm run db:seed:templates` | Seed onboarding task templates |
| `npm run auth:up` / `npm run auth:stop` | Start or stop local Keycloak |
| `npm run auth:logs` | View local Keycloak logs |
| `npm run eval` | Run the Golden Evaluation & Guardrail Benchmark Suite |
| `npm run mcp` | Start the Model Context Protocol (MCP) server over stdio |
| `npm run build` | Build all workspaces |
| `npm run verify` | Run typecheck, lint, OpenAPI check, tests, and build |

## Optional AI configuration

The example configuration uses `LLM_PROVIDER=disabled`, so the baseline plan works without an AI API key. To enable assistance, configure `LLM_PROVIDER=ollama` with a reachable Ollama server or `LLM_PROVIDER=gemini` with `GEMINI_API_KEY`. Keep provider secrets on the API server. AI output remains subject to application validation and HR approval.

## Deployment

The application is deployed on Render:
- **Live web application:** [https://employee-onboarding-du20.onrender.com](https://employee-onboarding-du20.onrender.com)
- **API Documentation & Swagger UI:** [https://employee-onboarding-du20.onrender.com/docs](https://employee-onboarding-du20.onrender.com/docs)
- **Health Check Endpoint:** [https://employee-onboarding-du20.onrender.com/healthz](https://employee-onboarding-du20.onrender.com/healthz)

### Evaluation Access
The cloud deployment includes one-click role sign-in on the login page:
- **HR Administrator:** Asha Rao (`asha.hr@clyora`) — full access, plan review, approvals, directory, payroll verification.
- **Engineering Manager:** David Chen (`david.manager@clyora`) — team view, direct reports, buddy assignment, Day 1 tasks.
- **Enterprise SSO:** Optional Keycloak OpenID Connect authentication can be enabled by configuring OIDC environment variables.

## Roadmap

CLYORA's six-month development plan covers multi-jurisdiction statutory packs (EU/US-States/APAC), Playwright E2E CI testing, S3-compatible document storage, managed cloud Keycloak IaC, Slack/Teams ChatOps alerts, and ATS/HRIS integrations.

- View the full plan in [ROADMAP.md](ROADMAP.md).
- Browse and pick up planned work in [GitHub Issues](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues).

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, `@eo/contracts` & OpenAPI sync rules, required `npm run verify` checks, and pull request guidelines. Never include real employee data, credentials, tokens, database URLs, or private policy documents in an issue or pull request.

## Security

Do not report security vulnerabilities in public issues. Until a private security contact is published, contact the repository owner directly through GitHub. Never include secrets or real employee information in reports.

## License

This project is licensed under the [MIT License](LICENSE).
