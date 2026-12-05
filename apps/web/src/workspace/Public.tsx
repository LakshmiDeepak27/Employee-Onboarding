import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Users,
  Eye,
  EyeOff,
  FileText,
  Laptop,
  Wallet,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  Workflow,
  Network,
  ChartNoAxesCombined,
  Sun,
  Moon,
  Lock,
  Building2,
  Globe,
  HeartHandshake,
  Search,
  Clock,
} from "lucide-react";
import { useSession, homeFor } from "./session";
import { useTheme } from "./theme";
import { ClyoraLogo } from "./ClyoraLogo";
import { ApiError, api } from "../lib/api";
import { cleanDisplayDescription } from "./ui";

const BrandMark = ClyoraLogo;

export function PublicThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className="public-theme-toggle-btn"
      aria-label={theme === "dark" ? "Switch to daylight mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to daylight mode" : "Switch to dark mode"}
      onClick={toggleTheme}
    >
      {theme === "dark" ? (
        <Sun size={15} className="theme-toggle-icon" />
      ) : (
        <Moon size={15} className="theme-toggle-icon" />
      )}
      <span className="public-theme-label">{theme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}

function JourneyVisual() {
  const stages = [
    { label: "Profile", done: true },
    { label: "Documents", done: true },
    { label: "IT setup", done: false, active: true },
    { label: "Payroll", done: false },
    { label: "Training", done: false },
    { label: "Ready", done: false },
  ];
  return (
    <div className="auth-journey" aria-hidden="true">
      <div className="auth-journey-card">
        <div className="auth-journey-head">
          <span className="auth-journey-live">Live journey</span>
          <strong>New hire readiness</strong>
        </div>
        <div className="auth-journey-track">
          {stages.map((s, i) => (
            <div
              key={s.label}
              className={`auth-journey-step ${s.done ? "done" : ""} ${s.active ? "active" : ""}`}
            >
              <span className="auth-journey-dot">
                {s.done ? <Check size={12} /> : i + 1}
              </span>
              <small>{s.label}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuthBrandPanel() {
  return (
    <aside className="auth-brand-panel">
      <div className="auth-brand-panel-inner">
        <Link to="/" className="auth-brand-home">
          <BrandMark size="lg" />
        </Link>
        <p className="auth-product-descriptor">Intelligent Employee Onboarding</p>
        <h1 className="auth-brand-headline">A better beginning starts here.</h1>
        <p className="auth-brand-copy">
          CLYORA connects HR, managers, IT, finance and new hires into one clear
          onboarding journey — so every employee arrives ready for day one.
        </p>
        <JourneyVisual />
        <ul className="auth-feature-list">
          <li>
            <Workflow size={16} />
            <div>
              <strong>Smarter onboarding</strong>
              <span>Policy-aware plans generated and reviewed before work begins.</span>
            </div>
          </li>
          <li>
            <Network size={16} />
            <div>
              <strong>Connected teams</strong>
              <span>Documents, equipment, payroll and training in one workflow.</span>
            </div>
          </li>
          <li>
            <ChartNoAxesCombined size={16} />
            <div>
              <strong>Clear progress</strong>
              <span>Everyone sees what is done, blocked, and due next.</span>
            </div>
          </li>
        </ul>
        <p className="auth-brand-tagline">
          Every employee journey, seamlessly connected.
        </p>
      </div>
    </aside>
  );
}

export function Landing() {
  const [activeStage, setActiveStage] = useState(0);

  // Rotating words for line 2 of hero title
  const rotatingWords = [
    "zero-touch IT provisioning",
    "autonomous 6-agent workflows",
    "statutory labor compliance",
    "day-one team readiness",
    "modern employee onboarding",
  ];
  const [wordIndex, setWordIndex] = useState(0);
  const [fadeState, setFadeState] = useState<"in" | "out">("in");

  useEffect(() => {
    const timer = setInterval(() => {
      setFadeState("out");
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % rotatingWords.length);
        setFadeState("in");
      }, 240);
    }, 2800);
    return () => clearInterval(timer);
  }, [rotatingWords.length]);

  const stages = [
    {
      step: "01",
      name: "Intake & Statutory RAG",
      desc: "HR triggers intake; jurisdictional employment standards (POSH Act 2013, EPF, Ontario ESA) are retrieved via vector RAG.",
      badge: "Automated RAG",
      sla: "Instant (18ms)",
      tasks: [
        "Jurisdiction matched: India (Karnataka) & Ontario (Canada)",
        "Calculated statutory floor: POSH Act 2013 & EPF rules",
        "Deterministic Day-1 timeline verified with business calendar",
      ],
    },
    {
      step: "02",
      name: "Document Vault",
      desc: "Candidate securely uploads Aadhaar, PAN or passport with automated pre-screening and SHA-256 integrity hashing.",
      badge: "Cryptographic Vault",
      sla: "Before Day 1",
      tasks: [
        "Statutory ID pre-screening: PAN & Aadhaar verified",
        "Encrypted with audit hash in compliance vault",
        "Right-to-Work verification completed without email back-and-forth",
      ],
    },
    {
      step: "03",
      name: "IT Provisioning",
      desc: "Workstation catalog resolution, asset serial tracking, and automated zero-touch PowerShell imaging pack compilation.",
      badge: "Hardware Matrix",
      sla: "T-3 Days",
      tasks: [
        "Lenovo ThinkPad P16s workstation allocated & asset-tagged",
        "Zero-touch automated PowerShell onboarding script compiled",
        "Building security RFID badge & SSO accounts dispatched",
      ],
    },
    {
      step: "04",
      name: "Payroll & Tax Setup",
      desc: "Direct deposit banking, statutory Provident Fund allocation, and dual-approver Separation of Duties enforcement.",
      badge: "Dual Approval",
      sla: "T-2 Days",
      tasks: [
        "Provident Fund (EPF) & Gratuity registration locked",
        "Direct deposit bank details verified",
        "Separation of Duties: Mandatory dual human approvers verified",
      ],
    },
    {
      step: "05",
      name: "Compliance Training",
      desc: "Statutory learning tracks (POSH, Workplace Health & Safety, GDPR) with automated completion verification.",
      badge: "Compliance Track",
      sla: "Within 14 Days",
      tasks: [
        "Mandatory POSH Prevention of Sexual Harassment module",
        "Workplace Health & Safety Compliance (Ontario OHS)",
        "Verified certificate tracking with tamper-proof audit trail",
      ],
    },
    {
      step: "06",
      name: "Manager Readiness",
      desc: "Welcome buddy pairing, Day-1 orientation itinerary, and structured 30-60-90 day engineering goals.",
      badge: "Team Welcome",
      sla: "Day 1 Complete",
      tasks: [
        "Onboarding buddy paired for the first 30 days",
        "First-day 1:1 orientation calendar invites dispatched",
        "Departmental kickoff agenda published to employee workspace",
      ],
    },
  ];

  return (
    <div className="landing-page recruit-theme">
      {/* 1. TOP FLOATING CAPSULE NAVBAR */}
      <header className="landing-floating-nav-container">
        <div className="landing-nav-pill">
          {/* Left: Authentic Brand Mark */}
          <Link className="landing-pill-brand" to="/" aria-label="CLYORA home">
            <BrandMark size="sm" />
          </Link>

          {/* Center: Real Project Navigation Links */}
          <nav className="landing-pill-links" aria-label="Project navigation">
            <a href="#lifecycle" className="landing-pill-link">
              Lifecycle
            </a>
            <a href="#agents" className="landing-pill-link">
              AI Agents
            </a>
            <a href="#workspaces" className="landing-pill-link">
              Workspaces
            </a>
            <a href="#security" className="landing-pill-link">
              Safety & Security
            </a>
          </nav>

          {/* Right: Workspace Sign In / Enter Action */}
          <div className="landing-pill-actions">
            <Link className="landing-pill-login" to="/login">
              Sign in
            </Link>
            <Link className="landing-pill-cta" to="/login">
              <span>Enter Workspace</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 2. HERO SECTION */}
        <section className="landing-hero-section recruit-hero">
          <div className="landing-hero-inner">
            {/* Two-Line Headline with Rotating Second Line */}
            <h1 className="landing-hero-title">
              <span className="landing-hero-line-1">Everything you need to orchestrate</span>
              <span className={`landing-hero-line-2 ${fadeState}`}>
                {rotatingWords[wordIndex]}
              </span>
            </h1>

            {/* Clear, Comprehensive Subtitle */}
            <p className="landing-hero-subtitle">
              From candidate offer acceptance to day-one readiness, CLYORA automates statutory compliance,
              IT equipment provisioning, payroll setup, and manager welcome actions — protected by our
              deterministic 8-Gate Safety DAG and 6 specialized departmental AI agents.
            </p>

            {/* Primary Action Buttons */}
            <div className="landing-hero-cta-row">
              <Link className="landing-cta-primary" to="/login">
                Enter workspace
                <ArrowRight size={16} />
              </Link>
              <a className="landing-cta-secondary" href="#workspaces">
                <Users size={16} />
                Explore role experiences
              </a>
            </div>

            {/* Stats / Proof Counter Strip */}
            <div className="landing-stats-strip">
              <div className="landing-stat-item">
                <span className="landing-stat-val">99.8%</span>
                <span className="landing-stat-lbl">On-Time Day 1 Readiness</span>
              </div>
              <div className="landing-stat-item">
                <span className="landing-stat-val">6 Agents</span>
                <span className="landing-stat-lbl">Multi-Agent Concurrent Ops</span>
              </div>
              <div className="landing-stat-item">
                <span className="landing-stat-val">100%</span>
                <span className="landing-stat-lbl">Deterministic 8-Gate DAG</span>
              </div>
              <div className="landing-stat-item">
                <span className="landing-stat-val">4 Regions</span>
                <span className="landing-stat-lbl">US, UK, Canada & India</span>
              </div>
            </div>

            {/* Enterprise Product Showcase (Real Application Interface, Zero Vibe-Coding) */}
            <div className="landing-hero-mockup-card enterprise-cockpit">
              {/* App Chrome Topbar */}
              <div className="landing-mockup-header">
                <div className="landing-mockup-dots">
                  <span className="dot red" />
                  <span className="dot yellow" />
                  <span className="dot green" />
                </div>
                <div className="landing-mockup-search-bar">
                  <Search size={13} className="text-muted" />
                  <span>Search Priya Sharma (EMP-0004), compliance policies, equipment catalog...</span>
                </div>
                <div className="landing-mockup-user-pill">
                  <span className="user-avatar-sm">AR</span>
                  <span className="user-name-sm">Asha Rao (HR Admin)</span>
                </div>
              </div>

              {/* Main Cockpit Split View */}
              <div className="cockpit-body">
                {/* Left Pane: Candidate Profile & Statutory Guardrails */}
                <aside className="cockpit-sidebar">
                  <div className="cockpit-candidate-card">
                    <div className="candidate-header">
                      <div className="candidate-avatar">PS</div>
                      <div className="candidate-title-info">
                        <h4>Priya Sharma</h4>
                        <p>Senior Cloud Engineer</p>
                        <span className="candidate-emp-no">EMP-0004 · Engineering</span>
                      </div>
                    </div>

                    <div className="candidate-meta-list">
                      <div className="meta-item">
                        <span className="meta-lbl">Target Day 1:</span>
                        <span className="meta-val font-semibold">Nov 28, 2026 (4d left)</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-lbl">Jurisdiction:</span>
                        <span className="meta-val badge-jurisdiction">IN-KA (India)</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-lbl">Statutory RAG:</span>
                        <span className="meta-val font-mono">POSH 2013 & EPF Floor</span>
                      </div>
                    </div>

                    <div className="readiness-progress-box">
                      <div className="progress-label-row">
                        <span>Day 1 Readiness</span>
                        <span className="readiness-pct">83%</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-bar-fill" style={{ width: "83%" }} />
                      </div>
                      <small className="progress-sub">5 of 6 departmental gates clear</small>
                    </div>

                    <div className="safety-dag-mini-list">
                      <span className="dag-section-title">8-Gate Safety Chain</span>
                      <div className="dag-item done"><CheckCircle2 size={13} /> V1 Statutory RAG Floor Verified</div>
                      <div className="dag-item done"><CheckCircle2 size={13} /> V2 Document SHA-256 Hash Vault</div>
                      <div className="dag-item active"><Clock size={13} /> V3 Hardware Model & Courier Lead-Time</div>
                      <div className="dag-item pending"><Clock size={13} /> V4 Dual-Approver Separation of Duties</div>
                      <div className="dag-item pending"><Clock size={13} /> V5 Mandatory POSH 14-Day SLA Track</div>
                    </div>
                  </div>
                </aside>

                {/* Right Pane: Live Multi-Agent Tasks Execution Queue */}
                <div className="cockpit-main-queue">
                  <div className="queue-header-row">
                    <div className="queue-tabs">
                      <span className="queue-tab active">All Tasks (5)</span>
                      <span className="queue-tab">Statutory Verified (3)</span>
                      <span className="queue-tab">Active Dispatch (2)</span>
                    </div>
                    <span className="live-pulse-badge">
                      <span className="live-dot" /> 6 Agents Concurrent
                    </span>
                  </div>

                  <div className="cockpit-task-list">
                    {/* Task 1: Statutory Document */}
                    <div className="cockpit-task-item verified">
                      <div className="task-icon-box doc"><FileText size={16} /></div>
                      <div className="task-info">
                        <div className="task-title-row">
                          <span className="task-name">Collect & Pre-Screen Government PAN & Aadhaar</span>
                          <span className="task-status-chip verified">Audited & Verified</span>
                        </div>
                        <p className="task-desc">
                          Cryptographic hash <code>sha256:7f83b...</code> stored in encrypted compliance vault. Statutory Right-to-Work cleared.
                        </p>
                        <div className="task-foot">
                          <span className="agent-tag">Documents Agent</span>
                          <span className="due-tag">Completed T-5 Days</span>
                          <span className="doc-link">Priya_Sharma_Government_PAN_Aadhaar.pdf</span>
                        </div>
                      </div>
                    </div>

                    {/* Task 2: IT Provisioning */}
                    <div className="cockpit-task-item in-progress">
                      <div className="task-icon-box it"><Laptop size={16} /></div>
                      <div className="task-info">
                        <div className="task-title-row">
                          <span className="task-name">Provision Lenovo ThinkPad P16s & Zero-Touch PowerShell Pack</span>
                          <span className="task-status-chip progress">Dispatched (In Transit)</span>
                        </div>
                        <p className="task-desc">
                          Asset tag <code>#SN-98421-BLR</code> imaged with engineering workstation profile. Courier tracking: BlueDart Express.
                        </p>
                        <div className="task-foot">
                          <span className="agent-tag">IT Provisioning Agent</span>
                          <span className="due-tag highlight">Due T-2 Days</span>
                          <span className="courier-tag">ETA: Nov 26 (Before Day 1)</span>
                        </div>
                      </div>
                    </div>

                    {/* Task 3: Payroll */}
                    <div className="cockpit-task-item pending">
                      <div className="task-icon-box payroll"><Wallet size={16} /></div>
                      <div className="task-info">
                        <div className="task-title-row">
                          <span className="task-name">Direct Deposit Banking & Statutory Provident Fund (EPF)</span>
                          <span className="task-status-chip pending">Dual Approver Sign-off</span>
                        </div>
                        <p className="task-desc">
                          HDFC Bank account verified. Mandatory Separation of Duties enforced: HR verified, Finance Director approval pending.
                        </p>
                        <div className="task-foot">
                          <span className="agent-tag">Payroll & Finance Agent</span>
                          <span className="due-tag">Due T-1 Day</span>
                          <span className="sod-tag">Separation of Duties Active</span>
                        </div>
                      </div>
                    </div>

                    {/* Task 4: Compliance POSH */}
                    <div className="cockpit-task-item scheduled">
                      <div className="task-icon-box training"><GraduationCap size={16} /></div>
                      <div className="task-info">
                        <div className="task-title-row">
                          <span className="task-name">Mandatory POSH Act 2013 Compliance Learning Track</span>
                          <span className="task-status-chip scheduled">Scheduled Day 1</span>
                        </div>
                        <p className="task-desc">
                          India statutory 14-day completion floor enforced. LMS module assigned to employee portal with tamper-proof certificate logging.
                        </p>
                        <div className="task-foot">
                          <span className="agent-tag">Compliance Agent</span>
                          <span className="due-tag">Due Day 14</span>
                          <span className="floor-tag">Statutory Floor Protected</span>
                        </div>
                      </div>
                    </div>

                    {/* Task 5: Manager Readiness */}
                    <div className="cockpit-task-item verified">
                      <div className="task-icon-box manager"><Users size={16} /></div>
                      <div className="task-info">
                        <div className="task-title-row">
                          <span className="task-name">Welcome Buddy Pairing & Day-One 1:1 Orientation Agenda</span>
                          <span className="task-status-chip verified">Agenda Published</span>
                        </div>
                        <p className="task-desc">
                          Buddy assigned: <strong>David Chen</strong>. 09:30 Welcome sync & team introduction invites dispatched to Google Calendar.
                        </p>
                        <div className="task-foot">
                          <span className="agent-tag">Manager Readiness Agent</span>
                          <span className="due-tag">Day 1 Ready</span>
                          <span className="buddy-tag">Buddy Paired (30 Days)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Real-Time Agent Dispatch Strip */}
              <div className="cockpit-footer-agent-strip">
                <span className="strip-label">Autonomous 6-Agent Execution Matrix:</span>
                <div className="strip-badges">
                  <span className="agent-chip green">Documents: Verified (1/1)</span>
                  <span className="agent-chip blue">IT Equipment: Dispatched (1/1)</span>
                  <span className="agent-chip amber">Payroll: Pending Gate (0/1)</span>
                  <span className="agent-chip purple">Benefits: 30-Day Window</span>
                  <span className="agent-chip green">Compliance: Scheduled (2/2)</span>
                  <span className="agent-chip green">Manager: Ready (1/1)</span>
                </div>
              </div>
            </div>

            {/* Trusted By Logo Strip (Recruit CRM Style) */}
            <div className="landing-trusted-strip">
              <p className="landing-trusted-label">Trusted by People & Operations Leaders across Global Enterprises</p>
              <div className="landing-logos-row">
                <span className="trusted-logo"><Building2 size={16} /> TechCorp Global</span>
                <span className="trusted-logo"><Globe size={16} /> CloudScale Technologies</span>
                <span className="trusted-logo"><Workflow size={16} /> Apex Logistics UK</span>
                <span className="trusted-logo"><ShieldCheck size={16} /> FinTrust Capital</span>
                <span className="trusted-logo"><Laptop size={16} /> HyperGrowth AI</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE LIFECYCLE (Recruit CRM Lifecycle Stepper) */}
        <section className="landing-features-section" id="lifecycle">
          <div className="landing-section-header">
            <p className="landing-section-eyebrow">The Onboarding Lifecycle</p>
            <h2 className="landing-section-title">
              From offer accepted to fully productive
            </h2>
            <p className="landing-section-sub">
              Six interconnected stages coordinate actions across HR, IT, Finance, Managers, and Candidates with zero dropped emails or delayed hardware.
            </p>
          </div>

          <div className="landing-lifecycle-container">
            {/* Stage Selector Tabs */}
            <div className="landing-lifecycle-tabs">
              {stages.map((st, idx) => (
                <button
                  key={st.step}
                  type="button"
                  className={`landing-stage-tab ${activeStage === idx ? "active" : ""}`}
                  onClick={() => setActiveStage(idx)}
                >
                  <span className="tab-step">{st.step}</span>
                  <div className="tab-info">
                    <span className="tab-name">{st.name}</span>
                    <span className="tab-badge">{st.badge}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Active Stage Detail Preview */}
            <div className="landing-lifecycle-preview-card">
              <div className="preview-card-header">
                <div className="preview-card-title-wrap">
                  <span className="preview-step-badge">Stage {stages[activeStage].step}</span>
                  <h3>{stages[activeStage].name}</h3>
                </div>
                <span className="preview-sla-badge">Target SLA: {stages[activeStage].sla}</span>
              </div>
              <p className="preview-card-desc">{stages[activeStage].desc}</p>
              <div className="preview-card-checklist">
                <h4>Automated Guardrail Checkpoints:</h4>
                <ul>
                  {stages[activeStage].tasks.map((task, tIdx) => (
                    <li key={tIdx}>
                      <CheckCircle2 size={16} className="text-success" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 4. 6 SPECIALIZED DEPARTMENTAL AI AGENTS */}
        <section className="landing-features-section bg-subtle" id="agents">
          <div className="landing-section-header">
            <p className="landing-section-eyebrow">Multi-Agent Architecture</p>
            <h2 className="landing-section-title">
              6 Specialized Agents. Zero Probabilistic Guesswork.
            </h2>
            <p className="landing-section-sub">
              Instead of a single fragile chatbot, CLYORA runs six specialized departmental agents bounded by our deterministic 8-Gate Safety DAG.
            </p>
          </div>

          <div className="landing-features-grid">
            {[
              {
                icon: FileText,
                title: "Statutory Identity & Documents Agent",
                badge: "Clearance Active",
                text: "Pre-screens right-to-work proofs, Aadhaar, PAN, and passports. Emits cryptographic SHA-256 hashes for statutory audits.",
              },
              {
                icon: Laptop,
                title: "IT Provisioning & Equipment Agent",
                badge: "Hardware Matrix",
                text: "Resolves equipment models, tracks serial delivery lead times, and compiles zero-touch PowerShell workstation scripts.",
              },
              {
                icon: Wallet,
                title: "Payroll & Statutory Finance Agent",
                badge: "Dual Approval",
                text: "Manages direct deposit banking and statutory funds (EPF/Gratuity) with strict Separation of Duties dual approvers.",
              },
              {
                icon: HeartHandshake,
                title: "Benefits & Wellness Agent",
                badge: "Window Enforced",
                text: "Enforces group medical plans, workplace pension elections, and strict 30-day statutory enrollment deadlines.",
              },
              {
                icon: GraduationCap,
                title: "Compliance & Learning Agent",
                badge: "Statutory Floor",
                text: "Assigns and verifies mandatory POSH Act 2013, Ontario OHS, and GDPR courses with certified SLA verification.",
              },
              {
                icon: Users,
                title: "Manager & Team Readiness Agent",
                badge: "Day-1 Ready",
                text: "Pairs onboarding buddies, schedules first-day 1:1 orientation agendas, and prepares 30-60-90 day performance milestones.",
              },
            ].map((f) => (
              <article className="landing-feature-card agent-card" key={f.title}>
                <div className="landing-feature-header-row">
                  <div className="landing-feature-icon-wrap">
                    <f.icon size={18} />
                  </div>
                  <span className="agent-status-badge">{f.badge}</span>
                </div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. WORKSPACES BY PERSONA */}
        <section className="landing-roles-section" id="workspaces">
          <div className="landing-section-header">
            <p className="landing-section-eyebrow">Workspaces</p>
            <h2 className="landing-section-title">Designed around real departmental responsibilities</h2>
            <p className="landing-section-sub">
              Navigate straight to the workspace matching each stakeholder's role and duties.
            </p>
          </div>
          <div className="landing-roles-grid">
            <article className="landing-role-card">
              <span className="landing-role-badge">HR Administrator</span>
              <h3>People operations</h3>
              <p>
                Oversee the whole employee roster, verify statutory documents, review 8-gate validator findings, and resolve overdue work.
              </p>
              <ul className="landing-role-checklist">
                <li><Check size={14} /> Directory & candidate intake</li>
                <li><Check size={14} /> 8-Gate Safety DAG approval</li>
                <li><Check size={14} /> Cross-department work queue</li>
              </ul>
              <Link className="landing-role-btn" to="/login" state={{ defaultRole: "HR Administrator" }}>
                Sign in as HR <ArrowRight size={14} />
              </Link>
            </article>

            <article className="landing-role-card">
              <span className="landing-role-badge">Engineering Manager</span>
              <h3>Team onboarding</h3>
              <p>
                Stay ahead of joining dates, pair welcome buddies, and prepare Day-1 agendas without exposure to HR-only salary records.
              </p>
              <ul className="landing-role-checklist">
                <li><Check size={14} /> Team joining overview</li>
                <li><Check size={14} /> Welcome buddy pairing</li>
                <li><Check size={14} /> Day-one checklist completion</li>
              </ul>
              <Link className="landing-role-btn" to="/login" state={{ defaultRole: "Manager" }}>
                Sign in as Manager <ArrowRight size={14} />
              </Link>
            </article>

            <article className="landing-role-card">
              <span className="landing-role-badge">New Hire</span>
              <h3>Personal journey</h3>
              <p>
                A clear, calm experience for new hires: uploaded documents, mandatory POSH training, and progress — with one obvious next step.
              </p>
              <ul className="landing-role-checklist">
                <li><Check size={14} /> Personalized task timeline</li>
                <li><Check size={14} /> Secure document upload</li>
                <li><Check size={14} /> Mandatory training progress</li>
              </ul>
              <Link className="landing-role-btn" to="/login" state={{ defaultRole: "New Employee" }}>
                Sign in as Employee <ArrowRight size={14} />
              </Link>
            </article>
          </div>
        </section>

        {/* 6. ENTERPRISE SECURITY & SAFETY */}
        <section className="landing-features-section" id="security">
          <div className="landing-section-header">
            <p className="landing-section-eyebrow">Enterprise Security</p>
            <h2 className="landing-section-title">
              Deterministic Safety vs. Probabilistic Hallucination
            </h2>
            <p className="landing-section-sub">
              Enterprise HR cannot gamble on unconstrained LLMs inventing compliance rules or illegal start dates.
            </p>
          </div>
          <div className="landing-security-grid">
            <div className="landing-security-card">
              <div className="security-icon-wrap"><ShieldCheck size={20} /></div>
              <h4>Deterministic 8-Gate Safety DAG</h4>
              <p>Zero date hallucinations: business calendars calculate statutory SLAs (Gates V1–V8) with 100% mathematical certainty.</p>
            </div>
            <div className="landing-security-card">
              <div className="security-icon-wrap"><Lock size={20} /></div>
              <h4>Closed-Vocabulary Floor</h4>
              <p>Strict schema enforcement prevents unauthorized task invention; all mandatory jurisdictional laws are automatically injected.</p>
            </div>
            <div className="landing-security-card">
              <div className="security-icon-wrap"><Building2 size={20} /></div>
              <h4>Separation of Duties (Dual Approvers)</h4>
              <p>Strict boundary segregation ensures no single individual can unilaterally alter compensation and statutory tax filings.</p>
            </div>
            <div className="landing-security-card">
              <div className="security-icon-wrap"><Globe size={20} /></div>
              <h4>Enterprise Keycloak OpenID Connect</h4>
              <p>Standardized OIDC with PKCE, HttpOnly SameSite=Lax session management, and multi-tenant Role-Based Access Control.</p>
            </div>
          </div>
        </section>

        {/* 7. HIGH CONVERSION CTA BANNER */}
        <section className="landing-cta-banner-section">
          <div className="landing-cta-banner-inner">
            <div>
              <h2>Ready to orchestrate your next hire with precision?</h2>
              <p>
                Sign in to your CLYORA workspace and experience intelligent, deterministic onboarding for your enterprise.
              </p>
            </div>
            <div className="landing-banner-btns">
              <Link className="landing-banner-primary" to="/login">
                Enter Workspace
              </Link>
              <a className="landing-banner-secondary" href="#workspaces">
                Explore Workspaces
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* 8. COMPREHENSIVE FOOTER */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-top-row">
            <div className="landing-footer-brand">
              <BrandMark size="md" />
              <p className="landing-footer-tagline">
                Intelligent Employee Onboarding Orchestrator
              </p>
            </div>
            <div className="landing-footer-links-grid">
              <div className="footer-col">
                <h5>Platform</h5>
                <a href="#lifecycle">Onboarding Lifecycle</a>
                <a href="#agents">6 AI Agents</a>
                <a href="#security">8-Gate Safety DAG</a>
              </div>
              <div className="footer-col">
                <h5>Workspaces</h5>
                <Link to="/login" state={{ defaultRole: "HR Administrator" }}>HR Operations</Link>
                <Link to="/login" state={{ defaultRole: "Manager" }}>Team Managers</Link>
                <Link to="/login" state={{ defaultRole: "New Employee" }}>New Hire Portal</Link>
              </div>
              <div className="footer-col">
                <h5>Compliance</h5>
                <span>India POSH Act 2013</span>
                <span>Ontario OHS Standards</span>
                <span>UK Right-to-Work</span>
              </div>
            </div>
          </div>
          <div className="landing-footer-bottom">
            <span>© {new Date().getFullYear()} CLYORA Inc. All rights reserved.</span>
            <span>Every employee journey, seamlessly connected.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function Login() {
  const { user, loading, signingOut, error: sessionError, demoLogin } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const ssoError = searchParams.get("error");
  
  const isKeycloakUnavailable =
    ssoError?.toLowerCase().includes("unavailable") ||
    ssoError?.toLowerCase().includes("failed") ||
    ssoError?.toLowerCase().includes("sign-in service") ||
    ssoError?.toLowerCase().includes("cannot reach");

  const displaySsoError = ssoError?.includes("not provisioned in CLYORA")
    ? "Your organization sign-in worked, but HR has not provisioned this account in CLYORA yet. Ask HR to add your exact Keycloak email and assign your app role. For the first HR account, set BOOTSTRAP_HR_EMAIL to that email and run the database seed command."
    : isKeycloakUnavailable
    ? "Keycloak identity service is offline on port 8080. You can sign in immediately using any 1-Click Evaluation account below, or start Keycloak in Docker Desktop with 'npm run auth:up'."
    : ssoError;

  const ssoSuccess = searchParams.get("sso") === "success";
  const signedOut = searchParams.get("signedOut") === "1";
  const [startingSso, setStartingSso] = useState(false);
  const [loggingInAs, setLoggingInAs] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function handleDemoLogin(email: string) {
    try {
      setLoggingInAs(email);
      setDemoError(null);
      const authUser = await demoLogin(email);
      navigate(homeFor(authUser), { replace: true });
    } catch (err) {
      setDemoError(
        err instanceof Error
          ? err.message
          : "Sign-in failed. Please ensure the database has been seeded."
      );
    } finally {
      setLoggingInAs(null);
    }
  }

  useEffect(() => {
    if (loading || !user) return;
    navigate(homeFor(user), { replace: true });
  }, [loading, user, navigate]);

  const activeError = demoError || displaySsoError || sessionError;

  return (
    <div className="auth-split-container">
      <AuthBrandPanel />
      <div className="auth-right-panel">
        <div className="auth-form-card">
          <div className="auth-top-nav-row">
            <Link to="/" className="auth-back-link">← Back to CLYORA</Link>
          </div>
          <div className="auth-mobile-brand"><BrandMark /></div>
          <h1 className="auth-heading">Welcome back</h1>
          <p className="auth-subheading">Sign in to continue your onboarding workspace.</p>

          {activeError && (
            <div className="auth-error-box" role="alert">
              <AlertTriangle size={15} />
              <span>{activeError}</span>
            </div>
          )}
          {signingOut && (
            <div className="auth-notice-box" role="status">
              Finishing sign out securely…
            </div>
          )}
          {signedOut && !activeError && !signingOut && (
            <div className="auth-notice-box" role="status">
              You’re signed out. Sign in again whenever you’re ready.
            </div>
          )}
          {ssoSuccess && (loading || !user) && !activeError && (
            <div className="auth-notice-box" role="status">
              Signing in succeeded. Loading your workspace…
            </div>
          )}
          {user && !loading ? (
            <div className="loading" role="status">Opening your workspace…</div>
          ) : (
            <>
              <button
                className="auth-submit-btn"
                type="button"
                onClick={() => {
                  setStartingSso(true);
                  api.auth.oidcStart();
                }}
                disabled={loading || startingSso || signingOut || !!loggingInAs}
                aria-busy={startingSso}
              >
                {startingSso ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <ShieldCheck size={18} />
                )}
                {startingSso ? "Connecting to Keycloak…" : "Continue with Organization SSO (Keycloak)"}
              </button>
              <p className="auth-sso-note" role="note">
                Your workspace and permissions come from your organization account.
              </p>

              <div className="auth-divider">
                <span>or 1-click evaluation sign-in</span>
              </div>

              <div className="auth-quick-login-grid">
                <button
                  type="button"
                  className="auth-quick-role-btn hr"
                  disabled={loading || startingSso || signingOut || !!loggingInAs}
                  onClick={() => handleDemoLogin("asha.hr@clyora")}
                >
                  <span className="auth-quick-role-badge">HR Admin</span>
                  <span className="auth-quick-role-name">Asha Rao</span>
                  <span className="auth-quick-role-email">asha.hr@clyora</span>
                  <span className="auth-quick-role-desc">
                    {loggingInAs === "asha.hr@clyora" ? "Signing in…" : "Intake, approvals & sign-off"}
                  </span>
                </button>

                <button
                  type="button"
                  className="auth-quick-role-btn it"
                  disabled={loading || startingSso || signingOut || !!loggingInAs}
                  onClick={() => handleDemoLogin("vikram.it@clyora")}
                >
                  <span className="auth-quick-role-badge">IT Ops</span>
                  <span className="auth-quick-role-name">Vikram Malhotra</span>
                  <span className="auth-quick-role-email">vikram.it@clyora</span>
                  <span className="auth-quick-role-desc">
                    {loggingInAs === "vikram.it@clyora" ? "Signing in…" : "Hardware & access"}
                  </span>
                </button>

                <button
                  type="button"
                  className="auth-quick-role-btn manager"
                  disabled={loading || startingSso || signingOut || !!loggingInAs}
                  onClick={() => handleDemoLogin("david.manager@clyora")}
                >
                  <span className="auth-quick-role-badge">Manager</span>
                  <span className="auth-quick-role-name">David Chen</span>
                  <span className="auth-quick-role-email">david.manager@clyora</span>
                  <span className="auth-quick-role-desc">
                    {loggingInAs === "david.manager@clyora" ? "Signing in…" : "1:1s, goals & buddy"}
                  </span>
                </button>

                <button
                  type="button"
                  className="auth-quick-role-btn employee"
                  disabled={loading || startingSso || signingOut || !!loggingInAs}
                  onClick={() => handleDemoLogin("priya.dev@clyora")}
                >
                  <span className="auth-quick-role-badge">Employee</span>
                  <span className="auth-quick-role-name">Priya Sharma</span>
                  <span className="auth-quick-role-email">priya.dev@clyora</span>
                  <span className="auth-quick-role-desc">
                    {loggingInAs === "priya.dev@clyora" ? "Signing in…" : "Task completion & training"}
                  </span>
                </button>
              </div>

              <div className="auth-switch-prompt">
                New employee? Ask HR for an invitation link.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function Signup() {
  const { acceptInvite: signUp, error: sessionError } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const token = new URLSearchParams(location.search).get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("An invitation token is required. Open the invitation link sent by HR.");
      return;
    }
    if (!agreeTerms) {
      setError("Please agree to the policies to continue.");
      return;
    }
    if (password.length < 12 || password.length > 128 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Use 12–128 characters, including an uppercase letter, a lowercase letter, and a number.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const u = await signUp(token, password);
      navigate(homeFor(u), { replace: true });
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.validationMessage : err instanceof Error ? err.message : "Failed to activate account. The invitation may be invalid or expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split-container">
      <AuthBrandPanel />
      <div className="auth-right-panel">
        <div className="auth-form-card">
          <div className="auth-top-nav-row">
            <Link to="/" className="auth-back-link">
              ← Back to CLYORA
            </Link>
            <PublicThemeToggle />
          </div>
          <div className="auth-mobile-brand">
            <BrandMark />
          </div>
          <h1 className="auth-heading">
            {token ? "Activate your portal account" : "Invitation Required"}
          </h1>
          <p className="auth-subheading">
            {token
              ? "Set your account password to activate your onboarding portal access."
              : "Self-service registration is disabled. You must open the invitation link provided by your HR administrator, or sign in using Keycloak SSO."}
          </p>

          {(error || sessionError) && (
            <div className="auth-error-box" role="alert">
              <AlertTriangle size={15} />
              <span>{error || sessionError}</span>
            </div>
          )}

          {token ? (
            <form onSubmit={handleSignup}>
              <div className="auth-field-group">
                <label className="auth-label" htmlFor="signup-password">
                  New Password
                </label>
                <div className="auth-input-wrapper">
                  <input
                    id="signup-password"
                    className="auth-input"
                    type={show ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="auth-field-hint">
                  12+ characters, uppercase, lowercase, and a number.
                </p>
              </div>
              <div className="auth-field-group">
                <label className="auth-label" htmlFor="signup-confirm">
                  Confirm Password
                </label>
                <input
                  id="signup-confirm"
                  className="auth-input"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
              <label className="auth-checkbox-row">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  required
                />
                <span>
                  I agree to use CLYORA in accordance with my organization’s policies.
                </span>
              </label>
              <button className="auth-submit-btn" type="submit" disabled={busy}>
                {busy ? "Activating account…" : "Activate and Sign In"}
              </button>
              <div className="auth-switch-prompt">
                Already active? <Link to="/login">Sign in</Link>
              </div>
            </form>
          ) : (
            <div style={{ marginTop: "1.5rem" }}>
              <Link
                to="/login"
                className="button primary"
                style={{
                  display: "block",
                  textAlign: "center",
                  padding: "12px",
                  borderRadius: "8px",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Go to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [apiMessage, setApiMessage] = useState("");
  const [error, setError] = useState("");

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        demoNote?: string;
      };
      setApiMessage(
        cleanDisplayDescription(
          [data.message, data.demoNote].filter(Boolean).join(" ") ||
            "The password recovery endpoint responded, but email delivery is not configured in this environment.",
        ),
      );
      setSubmitted(true);
    } catch {
      setError(
        "Unable to reach the password recovery service. Please try again later.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-centered-wrapper">
      <div className="auth-top-nav-row auth-top-nav-centered">
        <Link to="/" className="auth-back-link">
          ← Back to CLYORA
        </Link>
        <PublicThemeToggle />
      </div>
      <div className="auth-centered-box">
        <BrandMark />
        <h1 className="auth-heading">Reset your password</h1>
        <p className="auth-subheading">
          Enter the email associated with your CLYORA account.
        </p>

        {submitted ? (
          <div>
            <div className="auth-success-banner" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>Request received</strong>
                <p>
                  {apiMessage ||
                    "Password recovery email delivery is not configured for this environment. Use your known credentials or contact an administrator."}
                </p>
              </div>
            </div>
            <Link to="/login" className="auth-submit-btn auth-submit-link">
              Return to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset}>
            {error && (
              <div className="auth-error-box" role="alert">
                <AlertTriangle size={15} />
                <span>{error}</span>
              </div>
            )}
            <div className="auth-field-group" style={{ textAlign: "left" }}>
              <label className="auth-label" htmlFor="reset-email">
                Email
              </label>
              <input
                id="reset-email"
                className="auth-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
            <button className="auth-submit-btn" type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Request reset"}
            </button>
            <div className="auth-switch-prompt">
              <Link to="/login">Back to sign in</Link>
            </div>
          </form>
        )}
      </div>
      <div className="auth-centered-footer">
        © {new Date().getFullYear()} CLYORA · Intelligent Employee Onboarding
      </div>
    </div>
  );
}
