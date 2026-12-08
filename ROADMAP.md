# CLYORA Six-Month Development Roadmap

This roadmap outlines the planned engineering milestones for **CLYORA — Employee Onboarding Orchestrator** over the next six months. Priorities focus on expanding global compliance coverage, hardening cloud production infrastructure, integrating enterprise HR/communication ecosystems, and extending safe multi-agent MCP workflows.

> Track active work and contribute to upcoming milestones via our [GitHub Issues](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues).

---

## Months 1–2: Global Compliance Expansion & Automated E2E Quality

**Goal:** Broaden statutory coverage across major hiring regions and guarantee regression-free multi-workspace flows in CI.

- **Multi-Jurisdiction Statutory Rule Packs**
  - Add validated compliance templates, tax checklists, and regional public-holiday calendars for **EU (`DE`, `FR`, `NL`)**, **US States (`US-CA`, `US-NY`, `US-TX`)**, and **APAC (`SG`, `AU`)**.
  - Expand `evals/run_evals.ts` golden personas and adversarial cross-border test cases in Gate `V3` and Gate `V4`.
- **End-to-End Browser Test Suite in CI**
  - Automate Playwright multi-role walkthrough tests (HR Intake -> Checkpoint 1 -> IT Hardware -> Manager Buddy/1:1 -> Employee Docs/Training -> Checkpoint 2 Sign-off) inside `.github/workflows/ci.yml`.
- **Accessibility & Localization Readiness**
  - WCAG 2.1 AA audit across workspace tables, modal dialogs, and form validation states, plus i18n message extraction scaffolding.

---

## Months 3–4: Cloud Production Infrastructure & Real-Time Collaboration

**Goal:** Eliminate single-node state dependencies and deliver real-time visibility across distributed HR, IT, Finance, and Manager teams.

- **S3-Compatible Object Storage Adapter**
  - Add a pluggable storage backend (`S3StorageAdapter` supporting AWS S3, Cloudflare R2, and MinIO) alongside local `.data/documents` storage while preserving SHA-256 checksum integrity and encrypted-at-rest metadata.
- **Managed Cloud Keycloak OIDC Deployment Blueprint**
  - Provide Terraform / Render Blueprint infrastructure-as-code templates for running dedicated Keycloak 26 instances with PostgreSQL persistence, automated realm provisioning, and SMTP secret rotation.
- **Real-Time Events & ChatOps Notifications**
  - Stream live task dependency unlocks, approval requests, and Gate `V7` human-review alerts via Server-Sent Events (SSE) and interactive Slack / Microsoft Teams notification adapters.

---

## Months 5–6: Enterprise HRIS Ecosystem, Offboarding & Agentic Interop

**Goal:** Integrate CLYORA into existing enterprise talent stacks and cover the full employee lifecycle with auditable compliance reporting.

- **HRIS & ATS Webhook Connectors**
  - Build signed webhook ingestion and bidirectional sync adapters for **Greenhouse**, **Lever**, **Workday**, and **BambooHR** so accepted candidate offers automatically trigger pre-boarding intake.
- **Offboarding & Crossboarding Orchestration DAGs**
  - Reuse the 8-Gate Validator Chain and dependency engine for reverse provisioning workflows (device recovery, SSO/VPN revocation schedules, final payroll clearance, and exit compliance checklists).
- **SOC 2 / ISO 27001 Compliance Audit Export Packs**
  - One-click signed PDF & CSV compliance bundles aggregating Checkpoint 1/2 approvals, `ValidationFinding` traces, dual-approver Separation of Duties logs, and SHA-256 document verification records.
- **Extended MCP Human-in-the-Loop Workflows**
  - Expand `clyora-onboarding-mcp` tools to support safe draft-plan generation and pending-approval summaries for **Claude Desktop**, **Claude Code**, and enterprise MCP clients while keeping final HR sign-off strictly gated.

---

## Milestone Summary

| Timeframe | Focus Area | Primary Deliverables | Tracked Issues |
|---|---|---|---|
| **Months 1–2** | Global Compliance & Testing | EU/US-State/APAC statutory packs, Playwright E2E CI pipeline, WCAG AA audit | [#4](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/4), [#5](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/5) |
| **Months 3–4** | Cloud Infra & Real-Time UX | S3/R2 document adapter, managed Keycloak IaC template, SSE + Slack/Teams alerts | [#6](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/6), [#7](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/7) |
| **Months 5–6** | Ecosystem & Full Lifecycle | ATS/HRIS webhooks, Offboarding DAGs, SOC 2 export packs, expanded Claude/MCP workflows | [#8](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/8), [#9](https://github.com/LakshmiDeepak27/Employee-Onboarding/issues/9) |
