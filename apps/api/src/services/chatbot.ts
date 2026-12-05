import type { ChatResponse, ActionProposal } from '@eo/contracts';
import { prisma } from '../db/client.js';
import { env } from '../config/env.js';
import type { AuthContext } from '../middleware/authenticate.js';
import { fallback, parseProviderOutput } from './chatbot-logic.js';
import { GoogleGenAI } from '@google/genai';

export function inferActionProposal(message: string, answer: string): ActionProposal | null {
  const msg = message.toLowerCase();
  const combined = (message + ' ' + answer).toLowerCase();

  // 1. Dayforce & General Onboarding Journeys
  if (/\b(dayforce|ceridian|hcm|onboard|workflow|journey|process|how it works)\b/i.test(msg)) {
    return {
      type: 'DOCUMENTS',
      title: 'Employee Onboarding Pipelines',
      description: 'Review active candidate-to-hire onboarding workflows and role-based milestones.',
      actionLabel: 'View Onboarding Documents',
      route: '/documents',
    };
  }

  // 2. Documents & Right-to-Work / Statutory Compliance
  if (/\b(doc|document|id proof|passport|address proof|tax|td1|i-9|upload|identity|verification|statutory|posh|gratuity|pf|provident)\b/i.test(msg)) {
    return {
      type: 'DOCUMENTS',
      title: 'Identity & Statutory Compliance Documents',
      description: 'Review statutory identification, tax withholding forms, and compliance acknowledgments.',
      actionLabel: 'Review Documents',
      route: '/documents',
    };
  }

  // 3. Manager Tasks & Buddy Setup
  if (/\b(manager|buddy|agenda|day 1|day one|first day|david chen|1-on-1|1:1|check-in|reporting)\b/i.test(msg)) {
    return {
      type: 'MANAGER',
      title: 'Manager Workspace & Buddy Setup',
      description: 'Assign onboarding peer buddy and review first-week orientation schedule.',
      actionLabel: 'Open Manager Tasks',
      route: '/managing',
    };
  }

  // 4. Equipment & IT
  if (/\b(equipment|laptop|macbook|thinkpad|monitor|hardware|badge|keyboard|dispatch|shipment|mouse|headset)\b/i.test(msg)) {
    return {
      type: 'EQUIPMENT',
      title: 'Hardware & IT Equipment',
      description: 'Review workstation provisioning status, hardware tracking, or request accessories.',
      actionLabel: 'View Equipment',
      route: '/equipment',
    };
  }

  // 5. Payroll & Compensation
  if (/\b(payroll|salary|bank|direct deposit|account|withholding|compensation|paycheck|direct-deposit)\b/i.test(msg)) {
    return {
      type: 'PAYROLL',
      title: 'Payroll & Direct Deposit Setup',
      description: 'Confirm direct deposit banking information and review statutory withholdings.',
      actionLabel: 'Verify Payroll',
      route: '/payroll',
    };
  }

  // 6. Roles & Permissions
  if (/\b(role|roles|permission|permissions|access|rbac|who can|authority)\b/i.test(msg)) {
    return {
      type: 'DOCUMENTS',
      title: 'Role-Based Access Control (RBAC)',
      description: 'Review granted system permissions, departmental scopes, and separation of duties.',
      actionLabel: 'View Effective Permissions',
      route: '/settings',
    };
  }

  // 7. Benefits & Health / Dental (ONLY if user explicitly asks)
  if (/\b(benefit|insurance|medical|health|dental|pension|vision|retirement|401k|wellness)\b/i.test(msg)) {
    return {
      type: 'BENEFITS',
      title: 'Statutory & Voluntary Benefits',
      description: 'Enroll in company medical, health insurance, and workplace pension plans.',
      actionLabel: 'Elect Benefits',
      route: '/benefits',
    };
  }

  // 8. Training & Compliance
  if (/\b(training|course|learning|l&d|ohs|security|compliance|mandatory|safety)\b/i.test(msg)) {
    return {
      type: 'TRAINING',
      title: 'Statutory Compliance Training',
      description: 'Access occupational health, data protection, and info security training modules.',
      actionLabel: 'Start Training',
      route: '/training',
    };
  }

  return null;
}

type RetrievedPolicyClause = {
  id: string;
  heading: string | null;
  body: string;
  document: { title: string; sourceUri: string };
};

const PRIVATE_QUERY =
  /\b(salary|payroll|bank|account number|national id|ssn|phone|personal email|medical|private|another employee|coworker|direct report)\b/i;

const GREETING_QUERY =
  /^\s*(hi|hello|hey|greetings|good\s+(morning|afternoon|evening)|who\s+are\s+you|what\s+is\s+this|what\s+is\s+clyora|what\s+can\s+you\s+do|help|about\s+clyora)\b/i;

const DAYFORCE_QUERY =
  /\b(dayforce|ceridian|hcm|workday|peoplesoft|interview|preparation)\b/i;

const MANAGER_QUERY =
  /\b(manager|managers|buddy|buddies|agenda|day 1|day one|first day|david chen|1-on-1|1:1|check-in)\b/i;

const REJECTION_QUERY =
  /\b(reject|rejects|rejected|rejection|change|changes|edit.*plan|what if.*reject|modify.*plan|custom task|hr.*change)\b/i;

const ROLES_QUERY =
  /\b(role|roles|permission|permissions|access|rbac|persona|personas)\b/i;

const STATUTORY_QUERY =
  /\b(statutory|compliance|posh|provident fund|epf|gratuity|tax|td1|i-9|right to work|jurisdiction|india|karnataka|ontario|uk)\b/i;

const EQUIPMENT_QUERY =
  /\b(equipment|laptop|laptops|macbook|thinkpad|hardware|monitor|monitors|shipment|dispatch|it setup)\b/i;

const PAYROLL_QUERY =
  /\b(payroll|salary|direct deposit|bank account|withholding|compensation|paycheck)\b/i;

const BENEFITS_QUERY =
  /\b(dental|teeth|medical|health insurance|health plan|benefits|vision|pension|401k|wellness)\b/i;

const ONBOARDING_PROCESS_QUERY =
  /\b(onboard|onboarding|clyora|workflow|workflow process|how does this work|how it works|steps)\b/i;

const STOP_WORDS = new Set([
  'what',
  'when',
  'where',
  'which',
  'does',
  'do',
  'how',
  'can',
  'the',
  'and',
  'for',
  'with',
  'about',
  'tell',
  'please',
  'are',
  'is',
]);

function queryTokens(message: string): string[] {
  return [
    ...new Set(
      message
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
        .split(/\s+/)
        .filter((token) => token.length >= 3 && !STOP_WORDS.has(token)),
    ),
  ].slice(0, 8);
}

function cleanAssistantText(text: string): string {
  return text
    .replace(/^[\t ]*[*+-][\t ]+/gm, '• ')
    .replace(/[\t ]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient) {
    const key = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (key) {
      geminiClient = new GoogleGenAI({ apiKey: key });
    }
  }
  return geminiClient;
}

export async function answerChat(
  auth: AuthContext,
  message: string,
  targetEmployeeId?: string,
): Promise<ChatResponse> {
  const cleanMsg = message.trim();

  // 1. Sensitive private queries regarding individual personal identifiers
  if (PRIVATE_QUERY.test(cleanMsg) && !targetEmployeeId && !auth.roles.includes('hr_admin')) {
    return fallback(
      'I cannot provide private financial information, personal identifiers, or another coworker’s data. Please check your personal profile or contact HR.',
      'unsupported',
    );
  }

  // 1b. Strict Domain Guardrail: Refuse out-of-scope non-Clyora queries (general coding, trivia, math, poems, etc.)
  const OUT_OF_SCOPE_QUERY =
    /\b(write\s+(a\s+)?(program|code|script|function|class|algorithm|regex|poem|story|song|essay|joke|recipe)|print\s+hello|hello\s*world|code\s+for|program\s+to|implement\s+(a\s+)?(sort|tree|graph|binary|stack|queue|algorithm)|who\s+won|weather\s+in|recipe\s+for|solve\s+this|what\s+is\s+\d+\s*[-+*/]\s*\d+|write\s+me\s+a\s+code)\b/i;

  if (OUT_OF_SCOPE_QUERY.test(cleanMsg)) {
    return {
      answer: `I am CLYORA’s AI assistant, strictly dedicated to **Enterprise Employee Onboarding & Workplace Operations**.

I cannot assist with general programming, coding, or unrelated external tasks. I am exclusively configured to help you with:
• **Onboarding Workflows**: Day 1 readiness milestones, task checklists, and role journeys
• **Statutory & Identity Documents**: Right-to-Work, PAN/Aadhaar verification, Form 12BB (India), and Form TD1 (Canada)
• **IT Hardware Provisioning**: Laptop allocation (ThinkPad / MacBook), dispatch tracking, and access credentials
• **Payroll & Banking**: Direct deposit setup, tax withholding declarations, and statutory Provident Fund (EPF)
• **Statutory Compliance Training**: POSH Act 2013, Ontario OHSA, and workplace health & safety tracks
• **Manager & Team Enablement**: Day 1 welcome agendas, 1:1 check-in scheduling, and onboarding buddy pairing
• **Company Policies & Benefits**: Group health coverage enrollment windows and corporate leave policies

Please ask a question related to your onboarding journey or company policies!`,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: 'unsupported',
      actionProposal: null,
    };
  }

  // 2. Fetch real-time system stats from database
  let empCount = 0;
  let completedPlansCount = 0;
  let pendingPlansCount = 0;
  let activePlansCount = 0;
  let pendingTasksCount = 0;
  let completedTasksCount = 0;
  let deptNames = 'Engineering, Product, People Operations, IT, Finance';
  let dbAvailable = false;

  try {
    const [eCount, completedPlans, pendingPlans, pendingTasks, completedTasks, depts] = await Promise.all([
      prisma.employee.count(),
      prisma.onboardingPlan.count({ where: { status: 'COMPLETED' } }),
      prisma.onboardingPlan.count({
        where: {
          status: { in: ['DRAFT', 'AWAITING_APPROVAL', 'APPROVED', 'IN_PROGRESS', 'AWAITING_COMPLETION_APPROVAL'] },
        },
      }),
      prisma.planTask.count({ where: { status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'BLOCKED'] } } }),
      prisma.planTask.count({ where: { status: 'COMPLETED' } }),
      prisma.department.findMany({ select: { name: true }, take: 10 }),
    ]);
    empCount = eCount;
    completedPlansCount = completedPlans;
    pendingPlansCount = pendingPlans;
    activePlansCount = pendingPlans;
    pendingTasksCount = pendingTasks;
    completedTasksCount = completedTasks;
    if (depts.length > 0) {
      deptNames = depts.map((d) => d.name).join(', ');
    }
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }

  // 3. Model Context Protocol (MCP) Queries
  const MCP_QUERY =
    /\b(mcp|model context protocol|mcp server|mcp tools|mcp tool|mcp architecture|json-rpc|tool calling|function calling)\b/i;

  if (MCP_QUERY.test(cleanMsg)) {
    const mcpAnswer = `CLYORA implements a production **Model Context Protocol (MCP)** server adhering to the **JSON-RPC 2.0** specification. It exposes enterprise onboarding tools to external AI agents (e.g. Claude Desktop, Cursor, Antigravity, and Dayforce automated evaluation suites):

• **Dual Transport**: Supports both **stdio** (for local CLI agents) and **HTTP JSON-RPC 2.0** at \`/api/v1/mcp\`.
• **Live MCP Tools (6 Production Tools)**:
  1. \`clyora_get_agent_orchestration_status\`: Real-time status of all 6 agents and 8-Gate Safety DAG.
  2. \`clyora_verify_compliance_gates\`: Validates Right-to-Work, tax forms, and statutory safety prerequisites.
  3. \`clyora_get_onboarding_plan\`: Full 30-day task breakdown with statutory policy citations and SLAs.
  4. \`clyora_list_employees\`: Filtered directory search by jurisdiction, status, or department.
  5. \`clyora_query_hr_policy\`: Grounded semantic RAG retrieval across POSH, EPF, and Labor Acts.
  6. \`clyora_get_system_readiness\`: Live system health, active jurisdictions, and database metrics.

You can interactively test and execute these MCP tools in real-time under the **AI Agents & MCP** console in the Governance menu!`;

    return {
      answer: mcpAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'MCP Tool Runner',
        description: 'Test live JSON-RPC 2.0 Model Context Protocol tool execution.',
        actionLabel: 'Open AI & MCP Console',
        route: '/ai-orchestration',
      },
    };
  }

  // 3a. Dayforce HCM Alignment Queries
  const DAYFORCE_ALIGN_QUERY =
    /\b(dayforce|ceridian|dayforce hcm|hebbal|bengaluru|how does this fit dayforce|dayforce alignment|dayforce product)\b/i;

  if (DAYFORCE_ALIGN_QUERY.test(cleanMsg)) {
    const dayforceAnswer = `CLYORA is designed from the ground up to mirror **Dayforce's Human Capital Management (HCM)** platform standards across all 5 core enterprise domains:

• **1. HR & People Operations**: Complete candidate-to-hire lifecycle, statutory identity checks, Aadhaar/PAN AI OCR Pre-Screening, and Keycloak OIDC Single Sign-On.
• **2. Payroll Administration**: Direct deposit banking validation, statutory tax regimes (New vs Old § 115BAC), EPF UAN registration, and Payment of Gratuity Act tracking.
• **3. Benefits Administration**: Group medical insurance tier allocation (Silver/Gold/Platinum), dependent enrollments, and statutory maternity/paternity leave rules.
• **4. Workforce Management (IT & Equipment)**: Corporate workstation allocation matrix (MacBook Pro M3 vs ThinkPad T14s), automated cloud IAM access, and SLA dispatch tracking.
• **5. Talent Management (L&D Training)**: Mandatory statutory compliance certifications (POSH Anti-Harassment, InfoSec ISO 27001), automated quiz grading, and role bootcamps.

All 5 domains are unified under our **6 Autonomous AI Agents** and **8-Gate Safety DAG**, with full **Model Context Protocol (MCP)** interoperability.`;

    return {
      answer: dayforceAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Dayforce HCM Multi-Agent Map',
        description: 'Explore the 6-agent orchestration matrix aligned with Dayforce HCM.',
        actionLabel: 'View AI Orchestration',
        route: '/ai-orchestration',
      },
    };
  }

  // 3b. Multi-Agent Orchestration Queries (6 Specialized Agents)
  const AGENT_ORCHESTRATION_QUERY =
    /\b(6 agents|six agents|how many agents|agent orchestration|multi-agent|multi agent|orchestrator|what agents|who are the agents|orchestration architecture)\b/i;

  if (AGENT_ORCHESTRATION_QUERY.test(cleanMsg)) {
    const agentsAnswer = `CLYORA orchestrates **6 Specialized Departmental Agents** governed by a central **8-Gate Safety DAG**:

• **1. Statutory Identity & Documents Agent**: Coordinates Right-to-Work verification, ID proofs, and tax forms with AI Pre-Screening and manager approval.
• **2. IT Provisioning & Equipment Agent**: Resolves the workstation matrix (MacBook Pro / ThinkPad), tracks lead-time SLAs, and schedules dispatch.
• **3. Payroll & Compensation Agent**: Secures direct deposit banking and tax declarations with strict finance separation of duties.
• **4. Benefits & Wellness Agent**: Manages statutory workplace pensions (Auto-Enrolment / EPF) and medical/dental coverage enrollment windows.
• **5. Compliance & Training Agent**: Dispatches mandatory jurisdiction-specific courses (POSH Act 2013, OHS) and verifies completion scores.
• **6. Manager & Team Readiness Agent**: Guides people managers through day-one agendas, peer buddy assignments, and 1-on-1 welcome check-ins.

All 6 agents execute concurrently with zero hallucinated dates, governed by cryptographic audit hashes.`;

    return {
      answer: agentsAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Multi-Agent Orchestration',
        description: 'Inspect coordinated agent workflows across departments.',
        actionLabel: 'Open AI & MCP Console',
        route: '/ai-orchestration',
      },
    };
  }

  // 3a. Completed Onboarding Queries
  const COMPLETED_ONBOARDING_QUERY =
    /\b(how many employees.*(completed|finished).*onboarding|completed onboarding|how many.*completed onboarding|onboarding completed count|employees.*completed onboarding)\b/i;

  if (COMPLETED_ONBOARDING_QUERY.test(cleanMsg)) {
    if (!dbAvailable) {
      return {
        answer: 'Database information is currently unavailable to retrieve completed onboarding records. Please try again shortly or check the Onboarding Plans tab.',
        citations: [],
        grounded: true,
        provider: 'fallback',
        refusal: null,
      };
    }
    return {
      answer: `${completedPlansCount} employees have successfully completed their onboarding process.`,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Onboarding Plans',
        description: 'Review finalized onboarding records.',
        actionLabel: 'View Completed Plans',
        route: '/employees',
      },
    };
  }

  // 3b. Pending Onboarding Queries
  const PENDING_ONBOARDING_QUERY =
    /\b(how many employees.*pending.*onboarding|pending onboarding|how many.*in progress.*onboarding|onboarding pending count|employees.*pending onboarding|how many.*pending.*plans|pending onboarding plans)\b/i;

  if (PENDING_ONBOARDING_QUERY.test(cleanMsg)) {
    if (!dbAvailable) {
      return {
        answer: 'Database information is currently unavailable to retrieve pending onboarding records. Please try again shortly or check the Onboarding Plans tab.',
        citations: [],
        grounded: true,
        provider: 'fallback',
        refusal: null,
      };
    }
    return {
      answer: `${pendingPlansCount} employees are currently pending onboarding.`,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Active Onboarding Journeys',
        description: 'Monitor in-progress onboarding plans.',
        actionLabel: 'View Active Plans',
        route: '/employees',
      },
    };
  }

  // 3c. Registered Employees / Headcount Queries
  const REGISTERED_EMPLOYEES_QUERY =
    /\b(how many employees.*(registered|in the system|in clyora|there|exist)|how many.*registered employees|registered employees|registered employee count|total registered employees|how many employees are registered|how many employees|employee count|total employees|number of employees|how many people|total staff|team size|headcount)\b/i;

  if (REGISTERED_EMPLOYEES_QUERY.test(cleanMsg)) {
    if (!dbAvailable) {
      return {
        answer: 'Database information is currently unavailable to retrieve registered employee counts. Please try again shortly or inspect the Employees directory.',
        citations: [],
        grounded: true,
        provider: 'fallback',
        refusal: null,
      };
    }
    return {
      answer: `There are currently ${empCount} employees registered in the Clyora system.`,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Employee Directory',
        description: 'Browse active employee rosters and progress.',
        actionLabel: 'View Employees',
        route: '/employees',
      },
    };
  }

  // 3d. Pending Tasks Queries
  const PENDING_TASKS_QUERY =
    /\b(how many.*pending tasks|pending tasks count|how many tasks.*pending|tasks.*pending|what tasks are pending|pending task list|pending tasks)\b/i;

  if (PENDING_TASKS_QUERY.test(cleanMsg)) {
    if (!dbAvailable) {
      return {
        answer: 'Database information is currently unavailable to retrieve pending task counts. Please try again shortly or check your Work Queue.',
        citations: [],
        grounded: true,
        provider: 'fallback',
        refusal: null,
      };
    }
    return {
      answer: `There are currently ${pendingTasksCount} pending tasks requiring action across the organization.`,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Work Queue',
        description: 'Review and action pending onboarding tasks.',
        actionLabel: 'Open Work Queue',
        route: '/tasks',
      },
    };
  }

  // 4. Dayforce HCM & Enterprise Onboarding Queries
  if (DAYFORCE_QUERY.test(cleanMsg)) {
    const dayforceAnswer = `In enterprise Human Capital Management (HCM) like **Dayforce (Ceridian)**, employee onboarding bridges talent acquisition, core HR, and payroll into a unified continuous journey:

• **Candidate-to-Hire Transition**: Seamless conversion of applicant records into active employee profiles without duplicate data entry.
• **Statutory Compliance Engines**: Automated collection of Form I-9 / Right to Work verification, Form W-4 / Form 12BB / TD1 tax withholding, and direct deposit banking.
• **Manager & Team Enablement**: Automated checklists for reporting managers to assign an onboarding buddy (e.g. David Chen), schedule Day 1 welcome agendas, and plan 30-60-90 day milestones.
• **Cross-Department Workflow Routing**: Simultaneous task dispatch to IT (hardware provisioning), Finance (tax setup), and HR (document audit).
• **Continuous Payroll Integration**: Zero-sync latency where new hire earnings, benefits, and tax deductions feed directly into the payroll engine.

**CLYORA implements these Dayforce standards** using an **8-Gate Safety DAG**, deterministic business calendars, Indian/Canadian/UK statutory floors, and multi-department separation of duties.`;

    return {
      answer: dayforceAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Enterprise Onboarding Workflows',
        description: 'Review Dayforce-aligned onboarding journeys.',
        actionLabel: 'View Onboarding Plans',
        route: '/employees',
      },
    };
  }

  // 5. Manager Tasks & Buddy Setup
  if (MANAGER_QUERY.test(cleanMsg)) {
    const managerAnswer = `In CLYORA, **Manager Setup** empowers reporting managers to prepare new hires for success from Day One:

• **Assign an Onboarding Buddy**: Pair the new hire with a senior teammate (such as **David Chen**) for cultural alignment and technical mentoring.
• **Day One Welcome Schedule**: Create a structured itinerary (e.g., 09:00 Welcome & IT check, 11:00 Pod introductions, 14:00 Buddy sync).
• **Check-ins & Goals**: Schedule 30-day, 60-day, and 90-day progress check-ins.
• **Separation of Duties**: Managers focus strictly on team enablement; they cannot approve payroll, tax documents, or legal certifications.`;

    return {
      answer: managerAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'MANAGER',
        title: 'Manager Workspace',
        description: 'Configure buddy pairings and welcome schedules.',
        actionLabel: 'Open Manager Tasks',
        route: '/managing',
      },
    };
  }

  // 7. HR Authority, Plan Customization & Rejection
  if (REJECTION_QUERY.test(cleanMsg)) {
    const rejectionAnswer = `In CLYORA, HR retains complete authority over the onboarding plan:

• **Editing & Custom Milestones**: HR can edit task descriptions, deadlines, and owners, or click **"Add Custom Onboarding Task"** to add company-specific requirements with 1-click Quick Templates (Security Badge & RFID, Parking Permit, Tooling Licenses).
• **Draft Plan Rejection**: If an AI-generated draft does not meet standards, HR can reject it with review notes or click **"Regenerate onboarding plan"**.
• **Zero-AI Statutory Fallback**: HR can check *"Use policy templates only (skip AI)"* to generate statutory compliance plans instantly without AI.
• **Active Workflow Protection**: Once approved and dispatched into **IN_PROGRESS**, plans cannot be overwritten, protecting active IT and Finance tasks from accidental disruption.`;

    return {
      answer: rejectionAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Onboarding Governance',
        description: 'Review and approve onboarding plans.',
        actionLabel: 'Review Plans',
        route: '/plans',
      },
    };
  }

  // 8. System Roles & RBAC Matrix
  if (ROLES_QUERY.test(cleanMsg)) {
    const rolesAnswer = `CLYORA enforces Role-Based Access Control (RBAC) across **4 enterprise roles**:

• **HR Administrator (e.g. Asha Rao)**: Enterprise-wide authority to create employee profiles, generate onboarding plans, audit statutory compliance, and approve workflow dispatch.
• **Reporting Manager (e.g. David Chen)**: Scoped access to direct reports to assign onboarding buddies and build Day 1 welcome agendas.
• **IT Administrator (e.g. Vikram Malhotra)**: Responsible for laptop hardware imaging, software license assignment, and office badge access.
• **Employee / New Hire (e.g. J Neelavathi, Priya Sharma)**: Access to the self-service employee portal to upload identity documents, complete compliance courses, and elect benefits.`;

    return {
      answer: rolesAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Effective Permissions',
        description: 'Inspect permissions and scope distributions.',
        actionLabel: 'View Effective Permissions',
        route: '/settings',
      },
    };
  }

  // 9. Statutory Documents & Multi-Jurisdiction Rules
  if (STATUTORY_QUERY.test(cleanMsg)) {
    const statutoryAnswer = `CLYORA enforces automated statutory compliance floors tailored to the employee’s jurisdiction:

• **India (IN-KA — Karnataka)**:
  • Employees' Provident Fund (EPF) declaration & UAN capture
  • Payment of Gratuity Act nomination (Form F)
  • Prevention of Sexual Harassment (POSH) mandatory awareness training (within 14 days)
  • PAN and Aadhaar identity & address verification
  • Karnataka Workplace Compliance & Labor Standards
• **Canada (CA-ON — Ontario)**:
  • Federal & Provincial Form TD1 (Personal Tax Credits Return)
  • Occupational Health and Safety Act (OHSA) awareness training (within 7 days)
  • Legal Right to Work & Identity verification
• **United Kingdom (GB)**:
  • Home Office Statutory Right to Work verification
  • UK Data Protection Act / GDPR essentials training
  • Workplace Pension auto-enrolment`;

    return {
      answer: statutoryAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Statutory Documentation',
        description: 'Review mandatory tax and compliance forms.',
        actionLabel: 'Review Documents',
        route: '/documents',
      },
    };
  }

  // 10. IT Equipment & Hardware Provisioning
  if (EQUIPMENT_QUERY.test(cleanMsg)) {
    const equipAnswer = `CLYORA automates IT workstation provisioning with defined lead-time SLAs:

• **Hardware Catalog**: Standard workstations include **MacBook Pro 14"** (5-day lead time) and **ThinkPad X1 Carbon** (3-day lead time), with 27" 4K external monitors and security badges.
• **Imaging & Dispatch**: IT prepares and ships hardware to arrive 3–5 business days before the employee's start date.
• **Access Credentials**: Corporate SSO, email, and internal communication channels are pre-provisioned.`;

    return {
      answer: equipAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'EQUIPMENT',
        title: 'Hardware Provisioning',
        description: 'Track equipment assignment and shipment.',
        actionLabel: 'View Equipment',
        route: '/equipment',
      },
    };
  }

  // 11. Payroll & Direct Deposit
  if (PAYROLL_QUERY.test(cleanMsg)) {
    const payrollAnswer = `In CLYORA, payroll onboarding is tightly integrated to guarantee zero pay-cycle delays:

• **Direct Deposit Banking**: Employees provide direct deposit account numbers and void checks through the secure portal.
• **Tax Withholding**: Statutory withholding declarations (Form 12BB for India, Form TD1 for Canada) must be verified by Finance.
• **Separation of Duties**: Finance must review and lock payroll setups prior to the first payroll run; managers cannot modify payroll data.`;

    return {
      answer: payrollAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'PAYROLL',
        title: 'Payroll Verification',
        description: 'Review banking and withholding setups.',
        actionLabel: 'Verify Payroll',
        route: '/payroll',
      },
    };
  }

  // 12. Benefits & Healthcare (ONLY when user explicitly asks)
  if (BENEFITS_QUERY.test(cleanMsg)) {
    const benefitsAnswer = `Full-time employees are eligible for comprehensive medical, dental, and retirement benefits:

• **Enrollment Window**: Elections must be submitted within **30 calendar days** of the employee's official start date.
• **Healthcare Coverage**: Comprehensive group health coverage, preventative dental cleanings, prescription drugs, and vision care.
• **Retirement & Pension**: Statutory workplace pensions (UK Auto-Enrolment / India EPF) and voluntary retirement options.`;

    return {
      answer: benefitsAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'BENEFITS',
        title: 'Benefits Enrollment',
        description: 'Elect medical, dental and pension coverage.',
        actionLabel: 'Elect Benefits',
        route: '/benefits',
      },
    };
  }

  // 13. General Onboarding Process & Workflow Architecture
  if (ONBOARDING_PROCESS_QUERY.test(cleanMsg)) {
    const processAnswer = `Employee Onboarding in **CLYORA** follows a four-stage enterprise workflow:

• **1. Profile Initialization**: HR creates a candidate profile with role, start date, and statutory jurisdiction (e.g. **IN-KA** for India, **CA-ON** for Canada, **GB** for the UK).
• **2. Intelligent Plan Synthesis**: AI analyzes the role and jurisdiction to generate tailored tasks, while our **8-Gate Safety DAG** auto-inserts mandatory statutory compliance tasks (Provident Fund, POSH training, OHS) and calendar-computed SLAs.
• **3. HR Review & Sovereign Customization**: Before dispatch, HR can edit any task, add custom milestones using **1-Click Quick Templates** (Security Badge, Parking), or reject/regenerate the plan.
• **4. Cross-Department Execution**: Workflows dispatch simultaneously to **HR, Manager, IT, Finance, and Employee** with strict separation of duties.`;

    return {
      answer: processAnswer,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: {
        type: 'DOCUMENTS',
        title: 'Onboarding Journeys',
        description: 'Inspect active employee onboarding plans.',
        actionLabel: 'View Plans',
        route: '/plans',
      },
    };
  }

  // 14. Friendly Conversational Greeting
  if (GREETING_QUERY.test(cleanMsg) && cleanMsg.split(/\s+/).length <= 8) {
    return {
      answer: "Hi! I’m **CLYORA**, your enterprise Intelligent Employee Onboarding Assistant. I can assist with Dayforce-aligned onboarding workflows, statutory document verification (India PF/POSH, Canada TD1, UK RTW), manager buddy assignments, IT equipment provisioning, and system permissions. How can I help you today?",
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: inferActionProposal(cleanMsg, ''),
    };
  }

  // 14. Intelligent Clause Retrieval (Intent-Filtered: exclude dental unless query asks for benefits/dental)
  const isAskingBenefits = BENEFITS_QUERY.test(cleanMsg);
  const tokens = queryTokens(cleanMsg);
  let clauses: RetrievedPolicyClause[] = [];

  if (tokens.length > 0) {
    try {
      const candidateClauses = (await prisma.policyClause.findMany({
        where: {
          OR: tokens.flatMap((token) => [
            { body: { contains: token, mode: 'insensitive' as const } },
            { heading: { contains: token, mode: 'insensitive' as const } },
            { topics: { has: token } },
          ]),
        },
        select: {
          id: true,
          heading: true,
          body: true,
          document: { select: { title: true, sourceUri: true } },
        },
        take: 6,
      })) as RetrievedPolicyClause[];

      // Filter out dental/medical clauses if user is NOT asking about dental/benefits
      clauses = candidateClauses.filter((c) => {
        const isDentalClause =
          c.id === 'CA-ON-BEN-004' ||
          /dental|teeth|health insurance|medical plan/i.test(c.heading || '') ||
          /dental|cleanings/i.test(c.body);
        if (isDentalClause && !isAskingBenefits) {
          return false;
        }
        return true;
      }).slice(0, 3);
    } catch {
      clauses = [];
    }
  }

  // 15. Gemini Answer Generation (if configured)
  const client = getGeminiClient();
  if (client) {
    const candidateModels = [
      env.GEMINI_MODEL,
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash',
    ].filter((m): m is string => Boolean(m) && m !== 'gemini-2.5-flash' && m !== 'gemini-2.0-flash');

    const orgContext = `DATABASE INFORMATION & REAL-TIME ORGANIZATION STATS:
- Database connectivity: ${dbAvailable ? 'CONNECTED' : 'UNAVAILABLE'}
- Total registered employees in system: ${dbAvailable ? empCount : 'UNAVAILABLE'}
- Completed onboarding count: ${dbAvailable ? completedPlansCount : 'UNAVAILABLE'}
- Pending onboarding count: ${dbAvailable ? pendingPlansCount : 'UNAVAILABLE'}
- Pending tasks count: ${dbAvailable ? pendingTasksCount : 'UNAVAILABLE'}
- Company departments: ${deptNames}
- HR Administrator: Asha Rao (asha.hr@clyora)
- Engineering Manager: David Chen (david.manager@clyora)
- Core System Principles: Dayforce HCM candidate-to-hire workflows, 8-Gate Safety DAG (zero hallucinated dates or tasks), Indian statutory floor (PF, Gratuity, POSH), Canadian statutory floor (TD1, OHS), UK statutory floor (RTW, GDPR).`;

    const prompt = `You are Clyora's dedicated enterprise employee onboarding assistant.
User role: ${auth.roles.join(', ') || 'Employee'}
User question: "${cleanMsg}"

${orgContext}

CRITICAL STRICT DOMAIN RESTRICTION:
You are EXCLUSIVELY Clyora's Employee Onboarding and Workplace Operations Assistant.
You MUST REFUSE any request or question that is NOT related to:
1. Employee onboarding, Day 1 readiness, or new hire workflows
2. HR policies, handbooks, statutory compliance (POSH, EPF, Gratuity, TD1, Right to Work)
3. IT equipment, hardware (MacBook/ThinkPad), and workstation setup
4. Payroll, banking, direct deposit, and tax withholding
5. Manager responsibilities, welcome agendas, and buddy assignments
6. Employee directory or onboarding database statistics

If the user asks ANY question outside this scope (such as writing general code, programming, general knowledge, trivia, creative writing, homework, or external topics), you MUST POLITELY REFUSE:
Explain that you are exclusively dedicated to CLYORA employee onboarding, company policies, statutory compliance, equipment provisioning, payroll, and team readiness, and invite them to ask an onboarding-related question.
DO NOT answer out-of-scope queries or provide code for general programming requests.

RESPONSE RULES FOR IN-SCOPE QUERIES:
1. For questions about employee counts, registered employees, onboarding status, pending tasks, or employee records, retrieve and use the database statistics provided above. Never answer database-related questions using generic guidance or fabricated numbers.
2. For onboarding, HR policies, IT provisioning, payroll, and compliance queries, provide authoritative, structured guidance referencing Clyora processes and applicable statutory standards.
3. If database information is unavailable for a data query, clearly state so.
4. Keep responses concise, professional, and conversational.
5. CRITICAL: NEVER mention dental or health insurance coverage unless the user specifically asked about dental or healthcare benefits!
6. FORMATTING: Use clean markdown bullet points (•) and bold titles. Do not output raw asterisk bullets (*).

${
  clauses.length > 0
    ? `OFFICIAL COMPANY POLICY SOURCES:
${clauses.map((c) => `[ID: ${c.id}] ${c.heading || c.document.title}:\n${c.body}`).join('\n\n')}`
    : ''
}

Provide a direct, helpful, and beautifully formatted answer.`;

    for (const model of candidateModels) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API timeout')), 10000),
        );

        const res = await Promise.race([
          client.models.generateContent({
            model,
            contents: prompt,
          }),
          timeoutPromise,
        ]);

        const rawText = res.text?.trim();
        if (rawText) {
          const answerText = cleanAssistantText(rawText);
          return {
            answer: answerText,
            citations: clauses.map((c) => ({
              clauseId: c.id,
              heading: c.heading,
              quotedText: c.body.slice(0, 300),
              sourceUri: c.document.sourceUri,
            })),
            grounded: clauses.length > 0,
            provider: 'gemini',
            refusal: null,
            actionProposal: inferActionProposal(cleanMsg, answerText),
          };
        }
      } catch (e: any) {
        console.warn(`Gemini chat error with model ${model}:`, e?.message);
      }
    }
  }

  // 16. Fallback if relevant clauses exist (and not unwanted dental)
  if (clauses.length > 0) {
    const excerpt = (body: string) => (body.length > 220 ? `${body.slice(0, 217).trimEnd()}…` : body);
    const answer =
      'Company policy specifies:\n' +
      clauses.map((clause) => `• **${clause.heading ?? clause.document.title}**: ${excerpt(clause.body)}`).join('\n');

    return {
      answer,
      citations: clauses.map((clause) => ({
        clauseId: clause.id,
        heading: clause.heading,
        quotedText: excerpt(clause.body),
        sourceUri: clause.document.sourceUri,
      })),
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: inferActionProposal(cleanMsg, answer),
    };
  }

  // 17. Strictly Guardrailed Fallback (Zero Hallucinated Coding or Irrelevant Policies)
  // A. Check if query is explicitly onboarding or company policy related
  const IS_ONBOARDING_QUERY = /\b(onboard|joining|new hire|first day|day 1|start date|orientation|hr|policy|handbook|compliance|statutory|leave|holiday|document|equipment|laptop|payroll|salary|tax|manager|buddy)\b/i;
  if (IS_ONBOARDING_QUERY.test(cleanMsg)) {
    const defaultGuidance = `Here is enterprise onboarding guidance regarding **"${cleanMsg}"**:

• **HR & Statutory Documentation**: Complete identity verification, statutory tax forms (Form 12BB for India / Form TD1 for Canada), and emergency contacts.
• **Manager & Team Enablement**: Your reporting manager will schedule your Day One welcome agenda and assign an onboarding buddy.
• **Equipment & IT Setup**: Workstations (MacBook / ThinkPad) are imaged and dispatched 3–5 business days before start date.
• **Statutory Compliance**: Complete mandatory training (POSH awareness, Occupational Health & Safety) within your first 14 days.

For specialized policy inquiries, contact HR administration at **asha.hr@clyora**.`;

    return {
      answer: defaultGuidance,
      citations: [],
      grounded: true,
      provider: 'fallback',
      refusal: null,
      actionProposal: inferActionProposal(cleanMsg, defaultGuidance),
    };
  }

  // B. Out-of-Scope Fallback: Strictly refuse non-Clyora requests
  const outOfScopeAnswer = `I am CLYORA’s AI assistant, strictly dedicated to **Enterprise Employee Onboarding & Workplace Operations**.

I cannot answer general programming, coding, or unrelated external requests. I can assist you exclusively with:
• **Onboarding Workflows**: Day 1 readiness milestones, task checklists, and role journeys
• **Statutory & Identity Documents**: Right-to-Work, PAN/Aadhaar verification, Form 12BB (India), and Form TD1 (Canada)
• **IT Hardware Provisioning**: Laptop allocation (ThinkPad / MacBook), dispatch tracking, and access credentials
• **Payroll & Banking**: Direct deposit setup, tax withholding declarations, and statutory Provident Fund (EPF)
• **Statutory Compliance Training**: POSH Act 2013, Ontario OHSA, and workplace health & safety tracks
• **Manager & Team Enablement**: Day 1 welcome agendas, 1:1 check-in scheduling, and onboarding buddy pairing
• **Company Policies & Benefits**: Group health coverage enrollment windows and corporate leave policies

Please ask a question related to your onboarding journey or company policies!`;

  return {
    answer: outOfScopeAnswer,
    citations: [],
    grounded: true,
    provider: 'fallback',
    refusal: 'unsupported',
    actionProposal: null,
  };
}
