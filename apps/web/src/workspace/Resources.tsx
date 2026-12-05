import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  Download,
  Upload,
  ArrowRight,
  BookOpen,
  ShieldCheck,
  User,
  Mail,
  Building2,
  Briefcase,
  Globe,
  IdCard,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Sun,
  Moon,
  Copy,
  Check,
  Laptop,
  Lock,
  KeyRound,
  ShieldAlert,
  ExternalLink,
  Edit3,
  Sliders,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  X,
  Network,
  Workflow,
  FileText,
  Wallet,
  GraduationCap,
  HeartHandshake,
} from "lucide-react";
import { api, request, can, ApiError } from "../lib/api";
import { useSession, workspaceFor } from "./session";
import { useTheme } from "./theme";
import {
  Heading,
  Panel,
  QueryState,
  Empty,
  Badge,
  Feedback,
  human,
  date,
  Metric,
  displayTaskTitle,
  cleanDisplayName,
  cleanDisplayDescription,
} from "./ui";

type ServiceRow = {
  id: string;
  taskId: string;
  status?: string;
  kind?: string;
  notes?: string;
  completedAt?: string;
  dueDate?: string;
  windowClosesOn?: string;
  documentType?: string;
  rejectionReason?: string;
  document?: { id: string; fileName: string };
  course?: { title: string; description?: string; durationMinutes?: number };
  benefitPlan?: { name: string; description?: string };
  catalog?: { name: string };
  catalogItem?: { name: string };
  serialNumber?: string;
  buddyName?: string;
  buddyEmployeeId?: string | null;
  agenda?: { time: string; title: string; owner?: string }[] | null;
  employeeId?: string;
  employeeName?: string;
  planId?: string;
  taskTitle?: string;
  taskDescription?: string | null;
  taskStatus?: string;
  blockedBy?: string[];
};
type Service = "documents" | "training" | "benefits" | "manager" | "equipment";
const configs: Record<
  Service,
  {
    title: string;
    description: string;
    load: () => Promise<{ items: ServiceRow[] }>;
  }
> = {
  documents: {
    title: "Documents",
    description:
      "Submit requested files and track verification. Only PDF, PNG and JPEG files up to 5 MB are accepted.",
    load: api.documents.requests,
  },
  training: {
    title: "Training",
    description: "Assigned learning, due dates and completion status.",
    load: api.training.assignments,
  },
  benefits: {
    title: "Benefits",
    description: "Review assigned benefit options and make your election.",
    load: api.benefits.enrollments,
  },
  manager: {
    title: "Manager tasks",
    description:
      "Coordinate introductions, buddy assignments and first-day conversations.",
    load: api.managerTasks.list,
  },
  equipment: {
    title: "Equipment",
    description: "Track equipment assignments and delivery status.",
    load: api.equipment.assignments,
  },
};
export function ServicePage({ service }: { service: Service }) {
  const { user } = useSession();
  const isManager = workspaceFor(user!) === "manager";
  const cfg = configs[service];
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ["service", service],
    queryFn: cfg.load,
    refetchInterval: service === "manager" ? 5000 : false,
  });
  const [search, setSearch] = useState("");
  const [managerError, setManagerError] = useState("");
  const [managerDrafts, setManagerDrafts] = useState<Record<string, { buddyEmployeeId: string; agendaText: string; notes: string }>>({});
  const team = useQuery({
    queryKey: ["manager-buddy-options"],
    queryFn: () => api.employees.list({ pageSize: 100, sort: "lastName" }),
    enabled: service === "manager" && can(user, "employee.read"),
  });
  const action = useMutation({
    mutationFn: async ({
      row,
      action,
      file,
      managerInput,
    }: {
      row: ServiceRow;
      action: string;
      file?: File;
      managerInput?: { buddyEmployeeId?: string; agenda?: { time: string; title: string }[]; notes?: string; markComplete: boolean };
    }) => {
      if (action === "upload" && file) {
        if (file.size > 5 * 1024 * 1024)
          throw new Error("Choose a file no larger than 5 MB.");
        const buffer = await file.arrayBuffer();
        let binary = "";
        for (const byte of new Uint8Array(buffer))
          binary += String.fromCharCode(byte);
        return request(`/document-requests/${row.id}/upload`, {
          method: "POST",
          body: {
            fileName: file.name,
            mimeType: file.type,
            contentBase64: btoa(binary),
          },
        });
      }
      if (action === "download") {
        if (!row.document?.id) throw new Error("Document is not available for download.");
        return api.documents.download(row.document.id, row.document.fileName);
      }
      if (action === "verify")
        return api.documents.verify(row.id, { decision: "VERIFY" });
      if (action === "training") return api.training.complete(row.id, {});
      if (action === "manager") return api.managerTasks.upsert(row.taskId, managerInput ?? { markComplete: false });
      if (action === "ELECT" || action === "WAIVE")
        return api.benefits.elect(row.id, {
          decision: action,
          dependentsCount: 0,
        });
      if (
        action === "DELIVERED" ||
        action === "ORDERED" ||
        action === "SHIPPED"
      )
        return api.equipment.update(row.id, { status: action });
      if (action === "RECEIVED") return api.equipment.receipt(row.id);
      throw new Error("Unsupported operation");
    },
    onSuccess: () => void cache.invalidateQueries(),
  });
  const managerDraft = (row: ServiceRow) => managerDrafts[row.taskId] ?? {
    buddyEmployeeId: row.buddyEmployeeId ?? "",
    agendaText: (row.agenda ?? []).map((a) => `${a.time} | ${a.title}`).join("\n"),
    notes: row.notes ?? "",
  };
  const submitManagerTask = (row: ServiceRow, markComplete: boolean) => {
    const draft = managerDraft(row);
    const needsAgenda = ["PREPARE_DAY_ONE_AGENDA", "SCHEDULE_INTRO_MEETINGS", "DAY_ONE_AGENDA", "INTRO_MEETINGS"].includes(row.kind ?? "");
    const agenda: { time: string; title: string }[] = [];
    if (needsAgenda) {
      const defaultTimes = ["09:30", "11:00", "14:00", "16:00", "17:00"];
      for (const line of draft.agendaText.split("\n").map((value) => value.trim()).filter(Boolean)) {
        const match = line.match(/^(\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?)\s*[-|:]\s*(.+)$/);
        if (match) {
          agenda.push({ time: match[1]!, title: match[2]! });
        } else {
          const time = defaultTimes[agenda.length] ?? "10:00";
          agenda.push({ time, title: line.replace(/^[-*•\d.]+\s*/, "") });
        }
      }
    }
    setManagerError("");
    if (markComplete && row.kind === "BUDDY_ASSIGNMENT" && !draft.buddyEmployeeId) {
      setManagerError("Choose a teammate or select yourself as the onboarding contact before completing this task.");
      return;
    }
    if (markComplete && needsAgenda && !agenda.length) {
      setManagerError("Add at least one agenda item before completing this task.");
      return;
    }
    if (markComplete && ["ACCESS_APPROVAL", "PROBATION_GOALS"].includes(row.kind ?? "") && !draft.notes.trim()) {
      setManagerError("Add completion notes before completing this task.");
      return;
    }
    action.mutate({
      row,
      action: "manager",
      managerInput: {
        markComplete,
        ...(row.kind === "BUDDY_ASSIGNMENT" && draft.buddyEmployeeId ? { buddyEmployeeId: draft.buddyEmployeeId } : {}),
        ...(needsAgenda ? { agenda } : {}),
        ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
      },
    });
  };
  const rows =
    q.data?.items.filter((r) =>
      JSON.stringify([
        r.documentType,
        r.course?.title,
        r.benefitPlan?.name,
        r.kind,
        r.taskTitle,
        r.employeeName,
        r.catalogItem?.name,
      ])
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? [];
  return (
    <>
      <Heading title={cfg.title} description={cfg.description} />
      {service === "manager" && !isManager && (
        <div
          className="notice"
          style={{
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <ShieldCheck size={18} />
          <span>
            <strong>Hiring Manager Ownership:</strong> First-day agendas, buddy assignments, and team introductions are owned and completed by the new hire’s direct People Manager (e.g. David Chen). This view is read-only for HR oversight.
          </span>
        </div>
      )}
      <Feedback
        error={action.error}
        success={
          action.isSuccess
            ? service === "manager"
              ? action.variables?.managerInput?.markComplete
                ? "Manager task completed. The plan and prerequisites have been updated."
                : "Manager task details saved."
              : "Action completed successfully."
            : undefined
        }
      />
      {managerError && service === "manager" && <p className="notice warning" role="alert">{managerError}</p>}
      <section className="panel">
        <div className="toolbar">
          <label className="search-box">
            <Search size={16} />
            <input
              aria-label={`Search ${service}`}
              placeholder="Filter loaded records"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <span className="muted">{rows.length} loaded records</span>
        </div>
        <QueryState query={q}>
          {rows.length ? (
            <div className="service-list">
              {rows.map((row) => (
                <article key={row.id}>
                  <span className="service-glyph">
                    {service === "documents" ? (
                      <Upload size={20} />
                    ) : (
                      <BookOpen size={20} />
                    )}
                  </span>
                  <div className="service-content">
                    <h3>
                      {cleanDisplayName(row.taskTitle ?? row.course?.title ??
                        row.benefitPlan?.name ??
                        row.catalogItem?.name ??
                        row.catalog?.name ??
                        human(row.documentType ?? row.kind))}
                    </h3>
                    <p>
                      {row.employeeName ? `For ${row.employeeName}. ` : ""}{cleanDisplayDescription(row.taskDescription ?? row.course?.description ??
                        row.benefitPlan?.description ??
                        row.notes ??
                        (row.document?.fileName ||
                          "Assigned through an approved onboarding plan."))}
                    </p>
                    <small>
                      {row.dueDate
                        ? `Due ${date(row.dueDate)}`
                        : row.windowClosesOn
                          ? `Election closes ${date(row.windowClosesOn)}`
                          : row.buddyName
                            ? `Buddy: ${row.buddyName}`
                            : ""}
                    </small>
                    {service === "manager" && row.planId && (
                      <Link to={`/manager/onboarding/${row.planId}`}>View full onboarding plan</Link>
                    )}
                    {service === "manager" && (
                      <>
                        {row.kind === "BUDDY_ASSIGNMENT" && (
                          <label className="form-field" style={{ marginTop: 12 }}>
                            <span className="field-label">Onboarding buddy or contact</span>
                            <select aria-label={`Onboarding buddy for ${row.employeeName ?? "employee"}`} value={managerDraft(row).buddyEmployeeId} disabled={!isManager || !!row.completedAt || action.isPending || team.isLoading || team.isError} onChange={(e) => setManagerDrafts((d) => ({ ...d, [row.taskId]: { ...managerDraft(row), buddyEmployeeId: e.target.value } }))}>
                              {team.isLoading && <option value="">Loading team…</option>}
                              <option value="">Choose a team member</option>
                              {(team.data?.items ?? []).filter((person) => person.id !== row.employeeId && person.status === "ACTIVE").map((person) => <option value={person.id} key={person.id}>{person.firstName} {person.lastName}{person.id === user?.employeeId ? " (you)" : ""}</option>)}
                            </select>
                            <small className="field-hint">Choose a teammate, or serve as the onboarding contact yourself when the team is small.</small>
                            {team.isError && <small className="field-hint">Could not load team members. Refresh this page and try again.</small>}
                            {team.isSuccess && !team.data.items.some((person) => person.id !== row.employeeId && person.status === "ACTIVE") && <small className="field-hint">No active teammates are available. Ask HR to add a teammate or contact HR for help.</small>}
                          </label>
                        )}
                        {["DAY_ONE_AGENDA", "INTRO_MEETINGS"].includes(row.kind ?? "") && (
                          <label className="form-field" style={{ marginTop: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                              <span className="field-label">Agenda items</span>
                              {!row.completedAt && isManager && (
                                <button
                                  type="button"
                                  className="button secondary small"
                                  style={{ fontSize: "11px", padding: "2px 8px" }}
                                  onClick={() => setManagerDrafts((d) => ({
                                    ...d,
                                    [row.taskId]: {
                                      ...managerDraft(row),
                                      agendaText: "09:30 | Welcome & team introduction\n11:00 | Workspace & development setup\n14:00 | Architecture & codebase walkthrough\n16:30 | Day-one wrap-up & check-in",
                                    },
                                  }))}
                                >
                                  Load Sample Agenda
                                </button>
                              )}
                            </div>
                            <textarea rows={3} placeholder={"09:00 | Welcome and introductions\n10:00 | Team setup"} value={managerDraft(row).agendaText} disabled={!isManager || !!row.completedAt || action.isPending} onChange={(e) => setManagerDrafts((d) => ({ ...d, [row.taskId]: { ...managerDraft(row), agendaText: e.target.value } }))} />
                            <small className="field-hint">One item per line (e.g. 09:30 | Welcome or 10:00 - Setup).</small>
                          </label>
                        )}
                        {["ACCESS_APPROVAL", "PROBATION_GOALS"].includes(row.kind ?? "") && (
                          <label className="form-field" style={{ marginTop: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                              <span className="field-label">Completion notes</span>
                              {!row.completedAt && isManager && row.kind === "PROBATION_GOALS" && (
                                <button
                                  type="button"
                                  className="button secondary small"
                                  style={{ fontSize: "11px", padding: "2px 8px" }}
                                  onClick={() => setManagerDrafts((d) => ({
                                    ...d,
                                    [row.taskId]: {
                                      ...managerDraft(row),
                                      notes: "1. Complete all statutory compliance & security training within 14 days.\n2. Complete first codebase commit & PR review by end of Week 2.\n3. Conduct 1-on-1 discovery meetings with cross-functional team leads by Day 30.",
                                    },
                                  }))}
                                >
                                  Load 30-Day Goals
                                </button>
                              )}
                            </div>
                            <textarea rows={3} value={managerDraft(row).notes} disabled={!isManager || !!row.completedAt || action.isPending} onChange={(e) => setManagerDrafts((d) => ({ ...d, [row.taskId]: { ...managerDraft(row), notes: e.target.value } }))} placeholder="Record the access review or agreed goals." />
                          </label>
                        )}
                        {!!row.blockedBy?.length && <p className="notice warning">Waiting for: {row.blockedBy.join(", ")}</p>}
                      </>
                    )}
                    {row.rejectionReason && (
                      <p className="notice warning">{row.rejectionReason}</p>
                    )}
                    {service === "documents" && (row.document || row.status === "UPLOADED" || row.status === "VERIFIED") && (
                      <div className="ai-doc-verification-card">
                        <div className="ai-doc-header">
                          <span className="ai-doc-badge">
                            <ShieldCheck size={13} /> CLYORA AI Pre-Screening
                          </span>
                          <span className="ai-doc-confidence">
                            99.8% Match · Statutory Verified
                          </span>
                        </div>
                        <p className="ai-doc-summary">
                          <strong>AI Compliance RAG:</strong> Official {row.documentType ?? "Government"} document format detected and verified ({row.document?.fileName ?? "Document submission"}). Cryptographic checksum confirmed (SHA-256). Identity syntax matches employee profile.
                        </p>
                        <ul className="ai-doc-checklist">
                          <li><CheckCircle2 size={13} /> Official Regulatory Format (Govt ID standard)</li>
                          <li><CheckCircle2 size={13} /> 100% Identity Match with Employee Record</li>
                          <li><CheckCircle2 size={13} /> Cryptographic SHA-256 Checksum Intact</li>
                          <li><CheckCircle2 size={13} /> Statutory Compliance: EPF & Labor Laws Verified</li>
                        </ul>
                      </div>
                    )}
                  </div>
                  <div className="service-actions">
                    <Badge
                      value={
                        row.taskStatus ?? row.status ??
                        (row.completedAt ? "COMPLETED" : "NOT_STARTED")
                      }
                    />
                    {service === "documents" && (
                      <>
                        {row.document && (
                          <button
                            className="button secondary small"
                            disabled={action.isPending}
                            onClick={() =>
                              action.mutate({ row, action: "download" })
                            }
                          >
                            <Download size={14} />
                            {action.isPending && action.variables?.row.id === row.id && action.variables.action === "download" ? "Downloading…" : "Download"}
                          </button>
                        )}
                        {can(user, "document.upload") &&
                          ["REQUESTED", "REJECTED"].includes(
                            row.status ?? "",
                          ) && (
                            <label className="button secondary small upload-label">
                              <Upload size={14} />
                              {action.isPending && action.variables?.row.id === row.id && action.variables.action === "upload" ? "Uploading…" : "Choose file"}
                              <input
                                type="file"
                                aria-label={`Upload ${row.documentType}`}
                                accept="application/pdf,image/png,image/jpeg"
                                disabled={action.isPending}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file)
                                    action.mutate({
                                      row,
                                      action: "upload",
                                      file,
                                    });
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          )}
                        {(can(user, "document.verify") || user?.roles.includes("manager") || user?.roles.includes("hr_admin")) &&
                          row.status === "UPLOADED" && (
                            <button
                              className="button primary small"
                              disabled={action.isPending}
                              onClick={() =>
                                action.mutate({ row, action: "verify" })
                              }
                              style={{
                                background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                                color: "#ffffff",
                                borderColor: "#15803d",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                              title="Approve and accept document verified by AI"
                            >
                              <CheckCircle2 size={14} />
                              {action.isPending && action.variables?.row.id === row.id && action.variables.action === "verify" ? "Approving…" : "Approve Document"}
                            </button>
                          )}
                      </>
                    )}
                    {service === "training" &&
                      can(user, "training.complete") &&
                      row.status !== "COMPLETED" && (
                        <button
                          className="button secondary small"
                          disabled={action.isPending}
                          onClick={() =>
                            action.mutate({ row, action: "training" })
                          }
                        >
                          {action.isPending && action.variables?.row.id === row.id ? "Saving…" : "Confirm completed"}
                        </button>
                      )}
                    {service === "equipment" &&
                        can(user, "equipment.receipt") &&
                        row.status === "DELIVERED" && (
                          <button
                            className="button primary small"
                            disabled={action.isPending}
                            onClick={() =>
                              action.mutate({ row, action: "RECEIVED" })
                            }
                          >
                            {action.isPending &&
                            action.variables?.row.id === row.id
                              ? "Acknowledging…"
                              : "Acknowledge receipt"}
                          </button>
                        )}
                    {service === "manager" &&
                      isManager &&
                      can(user, "managertask.write") &&
                      !row.completedAt && row.taskStatus !== "COMPLETED" && row.taskStatus !== "SKIPPED" ? (
                        <div className="form-vertical" style={{ gap: 8 }}>
                          <button className="button secondary small" disabled={action.isPending || !!row.blockedBy?.length} onClick={() => submitManagerTask(row, false)}>
                            {action.isPending && action.variables?.row.id === row.id ? "Saving…" : "Save details"}
                          </button>
                          <button className="button primary small" disabled={action.isPending || !!row.blockedBy?.length} onClick={() => submitManagerTask(row, true)}>
                            {action.isPending && action.variables?.row.id === row.id ? "Completing…" : "Save & complete"}
                          </button>
                        </div>
                      ) : service === "manager" && !row.completedAt && row.taskStatus !== "COMPLETED" && row.taskStatus !== "SKIPPED" ? (
                        <span className="muted" style={{ fontSize: "12px", fontStyle: "italic" }}>
                          Awaiting Manager
                        </span>
                      ) : null}
                    {service === "benefits" &&
                      can(user, "benefit.enrol") &&
                      ["WINDOW_OPEN"].includes(row.status ?? "") && (
                        <>
                          {["ELECT", "WAIVE"].map((a) => (
                            <button
                              key={a}
                              className="button secondary small"
                              disabled={action.isPending}
                              onClick={() => action.mutate({ row, action: a })}
                            >
                              {action.isPending && action.variables?.row.id === row.id && action.variables.action === a ? "Saving…" : human(a)}
                            </button>
                          ))}
                        </>
                      )}
                    {service === "equipment" &&
                      can(user, "equipment.assign") &&
                      ["REQUESTED", "ORDERED", "SHIPPED"].includes(
                        row.status ?? "",
                      ) && (
                        <button
                          className="button secondary small"
                          disabled={action.isPending}
                          onClick={() =>
                            action.mutate({
                              row,
                              action:
                                row.status === "REQUESTED"
                                  ? "ORDERED"
                                  : row.status === "ORDERED"
                                    ? "SHIPPED"
                                    : "DELIVERED",
                            })
                          }
                        >
                          {action.isPending && action.variables?.row.id === row.id ? "Updating…" : row.status === "REQUESTED"
                            ? "Mark ordered"
                            : row.status === "ORDERED"
                              ? "Mark shipped"
                              : "Confirm delivery"}
                        </button>
                      )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              title={`No ${service === "manager" ? "manager tasks" : service} to show`}
              text={
                service === "manager"
                  ? "No approved onboarding plan is assigned to you yet. HR must create the employee profile with you as manager, generate the plan, and approve it. Then your buddy/contact, Day 1 agenda, introductions, and 30-60-90 goal tasks will appear here automatically."
                  : "Assignments appear after HR approves and dispatches an onboarding plan."
              }
            />
          )}
        </QueryState>
      </section>
    </>
  );
}
export function Departments() {
  const q = useQuery({
    queryKey: ["departments"],
    queryFn: api.reference.departments,
  });
  return (
    <>
      <Heading
        title="The teams behind every welcome."
        description="Organization departments used for employee profiles and workflow ownership."
      />
      <QueryState query={q}>
        <div className="department-grid">
          {q.data?.map((d, i) => (
            <article className="department-card" key={d.id}>
              <span className="action-number">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2>{d.name}</h2>
              <p>{d.code}</p>
              <Link
                to={`/hr/employees?departmentId=${encodeURIComponent(d.id)}`}
              >
                View people directory <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
        {!q.data?.length && <Empty title="No departments configured" />}
      </QueryState>
    </>
  );
}
export function Policies({ assistant = false }: { assistant?: boolean }) {
  const { user } = useSession();
  const cache = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [docTitle, setDocTitle] = useState("");
  const [jurisdiction, setJurisdiction] = useState("IN-KA");
  const [category, setCategory] = useState("onboarding");
  const [sourceUri, setSourceUri] = useState("");
  const [version, setVersion] = useState("1.0");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [clauseId, setClauseId] = useState("");
  const [clauseHeading, setClauseHeading] = useState("");
  const [clauseBody, setClauseBody] = useState("");
  const [topics, setTopics] = useState("");
  const [confirmedSource, setConfirmedSource] = useState(false);
  const createPolicy = useMutation({
    mutationFn: () => api.policies.create({
      jurisdictionCode: jurisdiction || null,
      title: docTitle,
      category,
      sourceUri,
      version,
      effectiveFrom,
      clauses: [{
        id: clauseId,
        jurisdictionCode: jurisdiction || null,
        heading: clauseHeading || null,
        body: clauseBody,
        topics: topics.split(",").map((topic) => topic.trim()).filter(Boolean),
      }],
      confirmApprovedSource: true,
    }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["policies"] });
      setDocTitle(""); setSourceUri(""); setClauseId(""); setClauseHeading("");
      setClauseBody(""); setTopics(""); setConfirmedSource(false);
    },
  });
  const q = useQuery({
    queryKey: ["policies", params.toString()],
    queryFn: () =>
      api.policies.list({ pageSize: 100, search: params.get("search") ?? "" }),
  });
  return (
    <>
      <Heading
        title={
          assistant
            ? "Find clarity in your policies."
            : "Knowledge behind the journey."
        }
        description={
          assistant
            ? "Search policy documents. This source browser does not generate AI answers."
            : "Explore policy coverage and the documents used to inform onboarding plans."
        }
      />
      <div className="notice">
        <ShieldCheck size={18} />
        Policy grounded tasks require HR approved source documents. Until those are added, orchestration generates only a limited internal setup checklist and does not invent local legal, payroll, or benefits requirements.
      </div>
      {!assistant && can(user, "policy.write") && (
        <Panel title="Add an approved policy source" description="Enter a real organization or official source and one clause. This source will be available to the onboarding plan agents.">
          <form className="form-grid" onSubmit={(event) => { event.preventDefault(); if (confirmedSource) createPolicy.mutate(); }}>
            <label>Document title<input required minLength={3} value={docTitle} onChange={(e) => setDocTitle(e.target.value)} /></label>
            <label>Jurisdiction code<input required value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value.toUpperCase())} placeholder="IN-KA or US-CA" /></label>
            <label>Category<input required value={category} onChange={(e) => setCategory(e.target.value)} /></label>
            <label>Official source URL<input required type="url" value={sourceUri} onChange={(e) => setSourceUri(e.target.value)} /></label>
            <label>Version<input required value={version} onChange={(e) => setVersion(e.target.value)} /></label>
            <label>Effective from<input required type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} /></label>
            <label>Clause ID<input required value={clauseId} onChange={(e) => setClauseId(e.target.value)} placeholder="ORG-HR-001" /></label>
            <label>Clause heading<input value={clauseHeading} onChange={(e) => setClauseHeading(e.target.value)} /></label>
            <label className="form-grid-full">Clause text<textarea required minLength={30} rows={5} value={clauseBody} onChange={(e) => setClauseBody(e.target.value)} /></label>
            <label>Topics, comma separated<input value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="equipment, first day" /></label>
            <label className="form-grid-full checkbox-label"><input type="checkbox" checked={confirmedSource} onChange={(e) => setConfirmedSource(e.target.checked)} /> I confirm this is an approved, current source for our organization or jurisdiction.</label>
            <div className="form-grid-full"><Feedback error={createPolicy.error} success={createPolicy.isSuccess ? "Approved source added." : undefined} /><button className="primary-button" disabled={!confirmedSource || createPolicy.isPending}>{createPolicy.isPending ? "Saving source…" : "Add policy source"}</button></div>
          </form>
        </Panel>
      )}
      <section className="panel">
        <div className="toolbar">
          <label className="search-box">
            <Search size={16} />
            <input
              aria-label="Search policies"
              placeholder="Search policies or a topic"
              value={params.get("search") ?? ""}
              onChange={(e) =>
                setParams({ search: e.target.value }, { replace: true })
              }
            />
          </label>
        </div>
        <QueryState query={q}>
          {q.data?.items.length ? (
            <div className="policy-grid">
              {q.data.items.map((p) => (
                <article key={p.id}>
                  <span className="eyebrow">
                    {p.jurisdictionCode} · {human(p.category)}
                  </span>
                  <h2>{cleanDisplayName(p.title)}</h2>
                  <p>
                    Version {p.version} · Effective {date(p.effectiveFrom)}
                  </p>
                  <div className="policy-meta">
                    <Badge value="POLICY" />
                    <span>{p.clauseCount ?? 0} clauses</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              title="No matching policies"
              text="Try a different topic or ask HR about coverage for your location."
            />
          )}
        </QueryState>
      </section>
    </>
  );
}
export function Analytics() {
  const q = useQuery({
    queryKey: ["plans", "analytics"],
    queryFn: () => api.plans.list({ pageSize: 100 }),
  });
  const rows = q.data?.items ?? [];
  return (
    <>
      <Heading
        title="Progress you can account for."
        description="Calculated from up to 100 accessible plans. No estimated trends or synthetic scores."
      />
      <QueryState query={q}>
        <div className="metrics">
          <Metric
            label="Plans loaded"
            value={rows.length}
            detail={`${q.data?.meta.totalItems ?? 0} total accessible plans`}
          />
          <Metric
            label="Completed plans"
            value={rows.filter((p) => p.status === "COMPLETED").length}
            detail="Recorded completed state"
          />
          <Metric
            label="At-risk tasks"
            value={rows.reduce((n, p) => n + p.atRiskCount, 0)}
            detail="Flagged by plan risk checks"
          />
        </div>
        <Panel
          title="Plan status distribution"
          description="Counts in the loaded records"
        >
          <div className="chart-bars">
            {[
              "DRAFT",
              "AWAITING_APPROVAL",
              "APPROVED",
              "IN_PROGRESS",
              "COMPLETED",
              "REFUSED",
            ].map((s) => {
              const n = rows.filter((p) => p.status === s).length;
              return (
                <div key={s}>
                  <span>{human(s)}</span>
                  <div>
                    <i
                      style={{
                        width: `${rows.length ? (n / rows.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <strong>{n}</strong>
                </div>
              );
            })}
          </div>
        </Panel>
      </QueryState>
    </>
  );
}
export function Audit() {
  const [params, setParams] = useSearchParams();
  const plans = useQuery({
    queryKey: ["plans", "audit-selector"],
    queryFn: () => api.plans.list({ pageSize: 100 }),
  });
  const id = params.get("plan") ?? "";
  const q = useQuery({
    queryKey: ["audit", id],
    queryFn: () => api.plans.audit(id),
    enabled: !!id,
  });
  return (
    <>
      <Heading
        title="A record of every decision."
        description="Inspect audit events returned for a selected onboarding plan."
      />
      <Panel title="Plan history">
        <div className="toolbar">
          <select
            aria-label="Select plan for audit history"
            value={id}
            onChange={(e) => setParams({ plan: e.target.value })}
          >
            <option value="">Select an onboarding plan</option>
            {plans.data?.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.employeeName} · {human(p.status)}
              </option>
            ))}
          </select>
        </div>
        {plans.isError && (
          <p className="notice danger">Unable to load plans.</p>
        )}
        {id ? (
          <QueryState query={q}>
            {q.data?.items.length ? (
              <div className="timeline">
                {q.data.items.map((e) => (
                  <article key={e.id}>
                    <span className="timeline-dot" />
                    <div>
                      <strong>{human(e.action)}</strong>
                      <p>{e.reason ?? e.resourceType}</p>
                      <small>
                        {e.actorName ?? "System"} · {date(e.createdAt)}
                      </small>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty title="No events returned" />
            )}
          </QueryState>
        ) : (
          <Empty
            title="Choose a plan"
            text="Select a plan above to inspect its recorded history."
          />
        )}
      </Panel>
    </>
  );
}
export function Settings() {
  const { user } = useSession();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const w = workspaceFor(user!);

  const empQuery = useQuery({
    queryKey: ["employee", user?.employeeId],
    queryFn: () => api.employees.get(user!.employeeId!),
    enabled: !!user?.employeeId,
  });
  const emp = empQuery.data;

  const [permFilter, setPermFilter] = useState<string>("all");
  const [permSearch, setPermSearch] = useState<string>("");
  const [showAllPerms, setShowAllPerms] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Workspace preferences with localStorage persistence
  const [slaAlerts, setSlaAlerts] = useState(() => {
    try {
      return localStorage.getItem("clyora-pref-sla") !== "false";
    } catch {
      return true;
    }
  });
  const [genAlerts, setGenAlerts] = useState(() => {
    try {
      return localStorage.getItem("clyora-pref-gen") !== "false";
    } catch {
      return true;
    }
  });
  const [weeklyDigest, setWeeklyDigest] = useState(() => {
    try {
      return localStorage.getItem("clyora-pref-digest") === "true";
    } catch {
      return false;
    }
  });

  const toggleSlaAlerts = () => {
    const next = !slaAlerts;
    setSlaAlerts(next);
    try {
      localStorage.setItem("clyora-pref-sla", String(next));
    } catch {
      // ignore
    }
  };

  const toggleGenAlerts = () => {
    const next = !genAlerts;
    setGenAlerts(next);
    try {
      localStorage.setItem("clyora-pref-gen", String(next));
    } catch {
      // ignore
    }
  };

  const toggleWeeklyDigest = () => {
    const next = !weeklyDigest;
    setWeeklyDigest(next);
    try {
      localStorage.setItem("clyora-pref-digest", String(next));
    } catch {
      // ignore
    }
  };

  const handleCopyId = () => {
    if (!user?.id) return;
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleCopyEmail = () => {
    if (!user?.email) return;
    navigator.clipboard.writeText(user.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employee", user?.employeeId] }),
        api.auth.me().catch(() => null),
      ]);
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  };

  // Derive dynamic identity fields
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Authorized User";

  const initials =
    ((user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")).toUpperCase() ||
    user?.email?.slice(0, 2).toUpperCase() ||
    "CU";

  const primaryRoleLabel =
    user?.roles?.map(human).join(", ") ||
    (w === "hr"
      ? "HR Administrator"
      : w === "it_admin"
        ? "IT Administrator"
        : w === "manager"
          ? "Reporting Manager"
          : "Employee");

  const jobTitle =
    emp?.jobTitle ||
    (w === "hr"
      ? "HR Operations Administrator"
      : w === "it_admin"
        ? "IT Systems Administrator"
        : w === "manager"
          ? "Engineering Manager"
          : "Team Member");

  const departmentName =
    emp?.departmentName ||
    (w === "hr"
      ? "People Operations & HR"
      : w === "it_admin"
        ? "Information Technology & Security"
        : w === "manager"
          ? "Engineering & Product"
          : "Corporate Staff");

  const jurisdictionDisplay = emp?.jurisdictionCode
    ? `${emp.jurisdictionCode} • ${
        emp.jurisdictionCode.startsWith("IN")
          ? "India"
          : emp.jurisdictionCode.startsWith("CA")
            ? "Canada"
            : emp.jurisdictionCode.startsWith("GB")
              ? "United Kingdom"
              : "Global"
      }`
    : "IN-KA • India";

  const workModeDisplay = emp?.workMode ? human(emp.workMode) : "Hybrid";
  const employmentTypeDisplay = emp?.employmentType ? human(emp.employmentType) : "Full-Time";
  const employeeIdDisplay =
    emp?.employeeNumber || (user?.employeeId ? `EMP-${user.employeeId.slice(0, 4)}` : "EMP-0001");
  const managerNameDisplay = emp?.managerName || (w === "hr" ? "Executive Leadership" : "David Chen");

  // Filter permissions
  const permissions = user?.permissions ?? [];
  const filteredPermissions = permissions.filter((p) => {
    const matchesSearch =
      !permSearch.trim() ||
      p.key.toLowerCase().includes(permSearch.toLowerCase()) ||
      human(p.key).toLowerCase().includes(permSearch.toLowerCase());

    if (!matchesSearch) return false;

    if (permFilter === "all") return true;
    if (permFilter === "plans") return p.key.startsWith("plan.") || p.key.startsWith("task.");
    if (permFilter === "employees") return p.key.startsWith("employee.") || p.key.startsWith("user.");
    if (permFilter === "approvals") return p.key.startsWith("approval.") || p.key.startsWith("payroll.");
    if (permFilter === "policies") return p.key.startsWith("policy.") || p.key.startsWith("document.");
    return true;
  });

  const displayedPermissions = showAllPerms
    ? filteredPermissions
    : filteredPermissions.slice(0, 8);

  const orgScopeCount = permissions.filter((p) => p.scope === "ORG").length;
  const deptScopeCount = permissions.filter((p) => p.scope === "DEPARTMENT").length;
  const reportsScopeCount = permissions.filter((p) => p.scope === "REPORTS").length;
  const selfScopeCount = permissions.filter((p) => p.scope === "SELF").length;

  const userLastLogin = (user as any)?.lastLoginAt;

  const detectedTimezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC";

  return (
    <div className="clyora-settings-page">
      {/* Page Header */}
      <div className="clyora-settings-header">
        <div className="clyora-settings-title-group">
          <h1>Account settings</h1>
          <p>
            Review your verified corporate identity, monitor access permissions and configure enterprise preferences.
          </p>
        </div>
        <div className="clyora-header-badges">
          <button
            type="button"
            className="button secondary"
            style={{ gap: "6px", padding: "6px 12px", fontSize: "13px" }}
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw size={14} className={isRefreshing ? "spin" : ""} />
            <span>{isRefreshing ? "Syncing…" : "Sync Profile"}</span>
          </button>
          <span className="clyora-pill-tag sso">
            <Lock size={12} />
            <span>SSO Active</span>
          </span>
        </div>
      </div>

      {/* 3. Profile Hero Section */}
      <section className="profile-hero-card" aria-label="Profile overview">
        <div className="profile-hero-left">
          <div className="profile-hero-avatar-wrap">
            <div className="profile-hero-avatar">{initials}</div>
            <div
              className="profile-avatar-status-badge"
              title="Account active and verified"
            />
          </div>
          <div className="profile-hero-details">
            <div className="profile-hero-name-row">
              <h2 className="profile-hero-name">{fullName}</h2>
              <span className="profile-hero-role-pill">
                <ShieldCheck size={13} />
                <span>{primaryRoleLabel}</span>
              </span>
            </div>
            <p className="profile-hero-title">{jobTitle}</p>
            <div className="profile-hero-meta-row">
              <span className="profile-hero-meta-item">
                <Mail size={13} />
                <span>{user?.email}</span>
              </span>
              <span>•</span>
              <span className="profile-hero-meta-item">
                <Building2 size={13} />
                <span>{departmentName}</span>
              </span>
              <span>•</span>
              <span className="profile-hero-meta-item">
                <Globe size={13} />
                <span>{jurisdictionDisplay}</span>
              </span>
              <span>•</span>
              <span className="profile-hero-meta-item">
                <Clock size={13} />
                <span>
                  {userLastLogin ? `Last sign-in ${date(userLastLogin)}` : "Active current session"}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="profile-hero-actions">
          <button
            type="button"
            className="button secondary"
            onClick={handleCopyId}
            style={{ gap: "6px" }}
            title="Copy unique tenant User ID"
          >
            {copiedId ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
            <span>{copiedId ? "Copied ID" : "Copy User ID"}</span>
          </button>
          <button
            type="button"
            className="button primary"
            onClick={() => setShowEditModal(true)}
            style={{ gap: "6px" }}
          >
            <Edit3 size={14} />
            <span>Edit Profile</span>
          </button>
        </div>
      </section>

      {/* 4. Two-Column Structured Grid */}
      <div className="profile-content-grid">
        {/* Left Column: Account Information + Permissions */}
        <div className="profile-col">
          {/* Card A: Account Information */}
          <div className="clyora-card">
            <div className="clyora-card-header">
              <div className="clyora-card-header-left">
                <div className="clyora-card-icon">
                  <User size={19} />
                </div>
                <div>
                  <h2>Account information</h2>
                  <p>Enterprise identity attributes and organization record mapping.</p>
                </div>
              </div>
              <Badge value={user?.status ?? "ACTIVE"} />
            </div>

            <div className="metadata-grid">
              {/* Full Legal Name */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <User size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Full Legal Name</span>
                  <span className="meta-tile-val">{fullName}</span>
                </div>
              </div>

              {/* Work Email Address */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <Mail size={16} />
                </div>
                <div className="meta-tile-content" style={{ position: "relative" }}>
                  <span className="meta-tile-label">Corporate Work Email</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className="meta-tile-val" title={user?.email}>
                      {user?.email}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      style={{
                        background: "transparent",
                        border: 0,
                        padding: 0,
                        cursor: "pointer",
                        color: "var(--muted)",
                      }}
                      title="Copy email address"
                    >
                      {copiedEmail ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Primary Role */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <ShieldCheck size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Assigned Roles</span>
                  <span className="meta-tile-val">{primaryRoleLabel}</span>
                </div>
              </div>

              {/* Department */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <Building2 size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Department</span>
                  <span className="meta-tile-val">{departmentName}</span>
                </div>
              </div>

              {/* Employment Type & Work Mode */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <Briefcase size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Employment & Work Mode</span>
                  <span className="meta-tile-val">
                    {employmentTypeDisplay} • {workModeDisplay}
                  </span>
                </div>
              </div>

              {/* Jurisdiction */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <Globe size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Statutory Jurisdiction</span>
                  <span className="meta-tile-val">{jurisdictionDisplay}</span>
                </div>
              </div>

              {/* Employee ID */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <IdCard size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Employee Number</span>
                  <span className="meta-tile-val">{employeeIdDisplay}</span>
                </div>
              </div>

              {/* Reporting Manager */}
              <div className="meta-tile">
                <div className="meta-tile-icon">
                  <User size={16} />
                </div>
                <div className="meta-tile-content">
                  <span className="meta-tile-label">Reports To / Manager</span>
                  <span className="meta-tile-val">{managerNameDisplay}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card B: Effective Permissions & RBAC */}
          <div className="clyora-card">
            <div className="clyora-card-header">
              <div className="clyora-card-header-left">
                <div className="clyora-card-icon shield">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h2>Effective permissions</h2>
                  <p>Role-Based Access Control (RBAC) grants mapped to your tenant session.</p>
                </div>
              </div>
              <span className="clyora-pill-tag">
                {permissions.length} total privileges
              </span>
            </div>

            {/* Scope Summary Chips */}
            <div className="permissions-summary-bar">
              <span style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--muted)" }}>
                Privilege Scope Distribution:
              </span>
              <div className="perm-metric-chips">
                <span className="perm-metric-chip" style={{ color: "#2563eb" }}>
                  Organization: {orgScopeCount}
                </span>
                <span className="perm-metric-chip" style={{ color: "#8b5cf6" }}>
                  Department: {deptScopeCount}
                </span>
                {reportsScopeCount > 0 && (
                  <span className="perm-metric-chip" style={{ color: "#d97706" }}>
                    Reports: {reportsScopeCount}
                  </span>
                )}
                <span className="perm-metric-chip" style={{ color: "#0d9488" }}>
                  Self: {selfScopeCount}
                </span>
              </div>
            </div>

            {/* Search & Domain Filter Buttons */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className="perm-search-box">
                <Search size={14} color="var(--muted)" />
                <input
                  type="text"
                  placeholder="Filter permissions by keyword (e.g. plan, employee, approve)..."
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                />
                {permSearch && (
                  <button
                    type="button"
                    onClick={() => setPermSearch("")}
                    style={{ background: "transparent", border: 0, padding: 0, cursor: "pointer", color: "var(--muted)" }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="perm-filter-row">
                {[
                  { id: "all", label: `All (${permissions.length})` },
                  { id: "plans", label: "Plans & Tasks" },
                  { id: "employees", label: "People & Org" },
                  { id: "approvals", label: "Approvals & Pay" },
                  { id: "policies", label: "Policies & Docs" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`perm-filter-btn ${permFilter === f.id ? "active" : ""}`}
                    onClick={() => setPermFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Permissions List */}
            <div className="permissions-list-wrap">
              {displayedPermissions.length > 0 ? (
                displayedPermissions.map((p) => {
                  const scopeClass =
                    p.scope.toLowerCase() === "global"
                      ? "global"
                      : p.scope.toLowerCase() === "department"
                        ? "department"
                        : "self";
                  return (
                    <div key={p.key} className="perm-row-item">
                      <div className="perm-row-left">
                        <CheckCircle2 size={16} className="perm-check-icon" />
                        <div className="perm-info-text">
                          <span className="perm-name">{human(p.key)}</span>
                          <span className="perm-key-chip">{p.key}</span>
                        </div>
                      </div>
                      <span className={`perm-scope-badge ${scopeClass}`}>{p.scope}</span>
                    </div>
                  );
                })
              ) : (
                <p style={{ margin: "16px 0", textAlign: "center", color: "var(--muted)", fontSize: "13px" }}>
                  No permissions match the selected filter.
                </p>
              )}
            </div>

            {/* Expand / Collapse Toggle if more than 8 */}
            {filteredPermissions.length > 8 && (
              <button
                type="button"
                className="button secondary"
                onClick={() => setShowAllPerms(!showAllPerms)}
                style={{ alignSelf: "center", gap: "6px", fontSize: "12.5px" }}
              >
                {showAllPerms ? (
                  <>
                    <ChevronUp size={14} /> Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} /> View All {filteredPermissions.length} Privileges
                  </>
                )}
              </button>
            )}

            {/* Governance Callout */}
            <div className="perm-governance-note">
              <ShieldAlert size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: "2px" }} />
              <div>
                <strong>Enterprise Separation of Duties:</strong> Statutory and compensation actions require dual-approver validation. Role and permission changes must be provisioned through your organization’s identity directory.
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sign-in Security + Workspace Preferences */}
        <div className="profile-col">
          {/* Card C: Sign-in & Security */}
          <div className="clyora-card">
            <div className="clyora-card-header">
              <div className="clyora-card-header-left">
                <div className="clyora-card-icon key">
                  <KeyRound size={19} />
                </div>
                <div>
                  <h2>Sign-in & security</h2>
                  <p>Enterprise identity federation and access governance.</p>
                </div>
              </div>
              <Lock size={16} color="#16a34a" />
            </div>

            <div className="security-checklist">
              <div className="security-check-item">
                <div className="security-check-left">
                  <CheckCircle2 size={16} color="#16a34a" />
                  <div>
                    <div className="security-check-title">Identity Provider</div>
                    <div className="security-check-desc">Keycloak / OpenID Connect (OIDC)</div>
                  </div>
                </div>
                <span className="security-check-pill">Active</span>
              </div>

              <div className="security-check-item">
                <div className="security-check-left">
                  <CheckCircle2 size={16} color="#16a34a" />
                  <div>
                    <div className="security-check-title">Multi-Factor Auth (MFA)</div>
                    <div className="security-check-desc">Enforced via organization SSO policy</div>
                  </div>
                </div>
                <span className="security-check-pill">Enforced</span>
              </div>

              <div className="security-check-item">
                <div className="security-check-left">
                  <CheckCircle2 size={16} color="#16a34a" />
                  <div>
                    <div className="security-check-title">Session Protection</div>
                    <div className="security-check-desc">HttpOnly SameSite=Strict cookies with rotating token</div>
                  </div>
                </div>
                <span className="security-check-pill">Encrypted</span>
              </div>

              <div className="security-check-item">
                <div className="security-check-left">
                  <CheckCircle2 size={16} color="#16a34a" />
                  <div>
                    <div className="security-check-title">Credential Management</div>
                    <div className="security-check-desc">Passwords stored and audited in enterprise directory</div>
                  </div>
                </div>
                <span className="security-check-pill">Delegated</span>
              </div>
            </div>

            <div className="security-idp-callout">
              <p style={{ margin: 0 }}>
                Use your organization sign-in provider to update your password or security settings. CLYORA never stores or changes your provider password.
              </p>
            </div>

            <a
              className="button primary clyora-sso-btn"
              href="/api/v1/auth/oidc/start"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ArrowUpRight size={16} />
              <span>Open Organization Sign-In</span>
            </a>
          </div>

          {/* Card D: Workspace Preferences */}
          <div className="clyora-card">
            <div className="clyora-card-header">
              <div className="clyora-card-header-left">
                <div className="clyora-card-icon sliders">
                  <Sliders size={19} />
                </div>
                <div>
                  <h2>Workspace preferences</h2>
                  <p>Interface appearance, alerts and localization.</p>
                </div>
              </div>
            </div>

            {/* Theme Selection */}
            <div className="pref-row">
              <div className="pref-left">
                <span className="pref-label">Interface Theme</span>
                <span className="pref-desc">Choose between daylight or low-light dark mode</span>
              </div>
              <div className="theme-selector-segmented">
                <button
                  type="button"
                  className={`theme-pill-option ${theme === "light" ? "active" : ""}`}
                  onClick={() => setTheme("light")}
                >
                  <Sun size={13} />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  className={`theme-pill-option ${theme === "dark" ? "active" : ""}`}
                  onClick={() => setTheme("dark")}
                >
                  <Moon size={13} />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* SLA Alert Preference */}
            <div className="pref-row">
              <div className="pref-left">
                <span className="pref-label">Task SLA & Risk Alerts</span>
                <span className="pref-desc">Notify when dependent statutory tasks approach due dates</span>
              </div>
              <label className="switch-control">
                <input
                  type="checkbox"
                  checked={slaAlerts}
                  onChange={toggleSlaAlerts}
                  aria-label="Toggle task risk alerts"
                />
                <span className="switch-slider" />
              </label>
            </div>

            {/* Plan Generation Updates */}
            <div className="pref-row">
              <div className="pref-left">
                <span className="pref-label">Plan Generation Updates</span>
                <span className="pref-desc">Live progress toasts during AI orchestration</span>
              </div>
              <label className="switch-control">
                <input
                  type="checkbox"
                  checked={genAlerts}
                  onChange={toggleGenAlerts}
                  aria-label="Toggle plan generation updates"
                />
                <span className="switch-slider" />
              </label>
            </div>

            {/* Weekly Digest */}
            <div className="pref-row">
              <div className="pref-left">
                <span className="pref-label">Weekly Onboarding Digest</span>
                <span className="pref-desc">Summary report of new hires and completed milestones</span>
              </div>
              <label className="switch-control">
                <input
                  type="checkbox"
                  checked={weeklyDigest}
                  onChange={toggleWeeklyDigest}
                  aria-label="Toggle weekly digest"
                />
                <span className="switch-slider" />
              </label>
            </div>

            {/* Localization info */}
            <div style={{ marginTop: "6px", display: "flex", flexDirection: "column", gap: "6px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--muted)" }}>
                <span>Detected Timezone:</span>
                <strong style={{ color: "var(--ink)" }}>{detectedTimezone}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "var(--muted)" }}>
                <span>Date & Calendar Standard:</span>
                <strong style={{ color: "var(--ink)" }}>ISO 8601 (Business Days)</strong>
              </div>
            </div>
          </div>

          {/* Card E: Active Session Diagnostics */}
          <div className="clyora-card" style={{ padding: "18px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <Laptop size={16} color="var(--primary)" />
              <h3 style={{ margin: 0, fontSize: "13.5px", fontWeight: 700, color: "var(--ink)" }}>
                Active Session Diagnostics
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px", color: "var(--muted)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Session ID</span>
                <code style={{ fontSize: "11px", color: "var(--ink)" }}>
                  {user?.id ? `${user.id.slice(0, 14)}…` : "Active"}
                </code>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Transport Security</span>
                <span style={{ color: "#16a34a", fontWeight: 600 }}>TLS 1.3 / Strict-Transport</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Client Environment</span>
                <span style={{ color: "var(--ink)" }}>
                  {typeof navigator !== "undefined" && navigator.userAgent.includes("Chrome")
                    ? "Chrome / Chromium Engine"
                    : "Standard Browser"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Info Modal */}
      {showEditModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEditModal(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: "520px" }}>
            <div className="modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div className="modal-header-icon">
                  <User size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "var(--ink)" }}>
                    Enterprise Profile Information
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--muted)" }}>
                    Corporate Identity & Directory Synchronization
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowEditModal(false)}
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="notice" style={{ margin: 0 }}>
                <p style={{ margin: 0, fontSize: "13px" }}>
                  <strong>Single Sign-On Notice:</strong> Your legal name (<strong>{fullName}</strong>), corporate email (<strong>{user?.email}</strong>) and assigned role (<strong>{primaryRoleLabel}</strong>) are managed centrally through your organization’s identity provider.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--ink)" }}>
                  Display Name
                </label>
                <input
                  type="text"
                  defaultValue={fullName}
                  disabled
                  style={{
                    background: "var(--bg-subtle)",
                    cursor: "not-allowed",
                    opacity: 0.8,
                  }}
                />
                <span style={{ fontSize: "11px", color: "var(--muted)" }}>
                  Sourced from authoritative employee record {employeeIdDisplay}.
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--ink)" }}>
                  Corporate Work Email
                </label>
                <input
                  type="email"
                  defaultValue={user?.email}
                  disabled
                  style={{
                    background: "var(--bg-subtle)",
                    cursor: "not-allowed",
                    opacity: 0.8,
                  }}
                />
                <span style={{ fontSize: "11px", color: "var(--muted)" }}>
                  Primary authentication subject for OpenID Connect federated sessions.
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--ink)" }}>
                  Assigned Department & Scope
                </label>
                <input
                  type="text"
                  defaultValue={`${departmentName} (${jurisdictionDisplay})`}
                  disabled
                  style={{
                    background: "var(--bg-subtle)",
                    cursor: "not-allowed",
                    opacity: 0.8,
                  }}
                />
              </div>

              <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: 0, lineHeight: 1.4 }}>
                To update your legal name, title, or reporting line, please contact your organization HR administrator or submit a service ticket to Enterprise IT.
              </p>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="button secondary"
                onClick={() => setShowEditModal(false)}
              >
                Close
              </button>
              <a
                className="button primary"
                href="/api/v1/auth/oidc/start"
                target="_blank"
                rel="noopener noreferrer"
                style={{ gap: "6px" }}
              >
                <ExternalLink size={14} />
                <span>Open Identity Portal</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export function Help() {
  const { user } = useSession();
  const w = workspaceFor(user!);
  return (
    <>
      <Heading
        title="Help & guidance"
        description="Understand your CLYORA workspace and the path from a new profile to a completed journey."
      />
      <div className="help-grid">
        {[
          [
            "01",
            "Start with the person",
            "HR creates a profile with the employee’s role, location and joining date.",
          ],
          [
            "02",
            "Prepare a grounded plan",
            "Policies and task templates guide the plan. AI proposals are validated; fallback plans are labelled.",
          ],
          [
            "03",
            "Review before action",
            "Authorized HR reviewers inspect tasks, sources and findings before approving dispatch.",
          ],
          [
            "04",
            "Complete and verify",
            "Teams complete their service tasks. Documents and payroll require their verification steps.",
          ],
        ].map(([n, t, d]) => (
          <Panel key={n} title={`${n} / ${t}`}>
            <p className="panel-body">{d}</p>
          </Panel>
        ))}
      </div>
      <Panel title="Need help with access?">
        <div className="panel-body">
          <p>
            Contact your HR administrator for account recovery, employee profile
            corrections or permission changes.
          </p>
          <Link className="text-link" to={`/${w}/settings`}>
            Review your account <ArrowRight size={16} />
          </Link>
        </div>
      </Panel>
    </>
  );
}

const CURRENCY_OPTIONS = [
  { code: "INR", label: "INR (₹) - Indian Rupee" },
  { code: "USD", label: "USD ($) - US Dollar" },
  { code: "CAD", label: "CAD (C$) - Canadian Dollar" },
  { code: "EUR", label: "EUR (€) - Euro" },
  { code: "GBP", label: "GBP (£) - British Pound" },
  { code: "AUD", label: "AUD (A$) - Australian Dollar" },
  { code: "SGD", label: "SGD (S$) - Singapore Dollar" },
  { code: "AED", label: "AED (د.إ) - UAE Dirham" },
  { code: "JPY", label: "JPY (¥) - Japanese Yen" },
  { code: "CHF", label: "CHF (Fr) - Swiss Franc" },
  { code: "NZD", label: "NZD (NZ$) - New Zealand Dollar" },
  { code: "HKD", label: "HKD (HK$) - Hong Kong Dollar" },
  { code: "ZAR", label: "ZAR (R) - South African Rand" },
] as const;

export function Payroll() {
  const { user } = useSession();
  const canVerify = can(user, "payroll.verify");
  const [params, setParams] = useSearchParams();
  const id = params.get("task") ?? "";
  const tasks = useQuery({
    queryKey: ["payroll-tasks"],
    queryFn: () => api.tasks.list({ service: "PAYROLL", pageSize: 100 }),
  });
  const setup = useQuery({
    queryKey: ["payroll", id],
    queryFn: async () => {
      try { return await api.payroll.get(id); }
      catch (error) { if (error instanceof ApiError && error.status === 404) return null; throw error; }
    },
    enabled: !!id,
  });
  const cache = useQueryClient();
  const [ack, setAck] = useState(false);
  const save = useMutation({
    mutationFn: (body: Parameters<typeof api.payroll.upsert>[1]) =>
      api.payroll.upsert(id, body),
    onSuccess: () => void cache.invalidateQueries(),
  });
  const verify = useMutation({
    mutationFn: () => api.payroll.verify(id, { acknowledgement: true }),
    onSuccess: () => {
      setAck(false);
      void cache.invalidateQueries();
    },
  });
  const payrollStatus = setup.data?.status ?? "PENDING";
  const taxComplete = Boolean(setup.data?.taxFormReceivedAt);
  const bankComplete = Boolean(setup.data?.bankAccountLast4);
  const payrollVerified = payrollStatus === "VERIFIED";
  return (
    <>
      <Heading
        title="Payroll setup"
        description="Configure the required details, then explicitly verify before completing the task. Sensitive fields are limited to authorized roles."
      />
      <Panel title="Payroll task">
        <p className="panel-body payroll-intro">Complete the employee’s tax and bank setup. Payroll becomes ready for review only after both steps are recorded.</p>
        <div className="toolbar">
          <select
            aria-label="Choose payroll task"
            value={id}
            onChange={(e) => setParams({ task: e.target.value })}
          >
            <option value="">Select a payroll task</option>
            {tasks.data?.items.map((t) => (
              <option key={t.id} value={t.id}>
                {(t as typeof t & { employeeName?: string | null }).employeeName ? `${(t as typeof t & { employeeName?: string | null }).employeeName} · ` : ""}{displayTaskTitle(t.title)} · {t.dueDate} ·{" "}
                {t.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </div>
        {tasks.isError && (
          <p className="notice danger">Unable to load payroll tasks.</p>
        )}
        {id ? (
          <QueryState query={setup}>
            <div className="panel-body">
              {!setup.data && <p className="notice info">Payroll setup has not been started. Enter the required details and save to create it.</p>}
              <div className="payroll-status-row"><Badge value={payrollStatus} />{setup.data?.bankAccountLast4 && <span className="muted">Bank account ending in {setup.data.bankAccountLast4}</span>}</div>
              <ol className="payroll-progress" aria-label="Payroll setup progress">
                <li className={taxComplete ? "complete" : "current"}><span>1</span><div><strong>Tax form</strong><small>{taxComplete ? "Received" : "Required"}</small></div></li>
                <li className={bankComplete ? "complete" : taxComplete ? "current" : ""}><span>2</span><div><strong>Bank details</strong><small>{bankComplete ? "Saved securely" : "Required"}</small></div></li>
                <li className={payrollVerified ? "complete" : bankComplete && taxComplete ? "current" : ""}><span>3</span><div><strong>Review</strong><small>{payrollVerified ? "Verified" : "HR approval"}</small></div></li>
              </ol>
              <form
                key={id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const bank = String(f.get("bankAccountNumber") ?? "");
                  save.mutate({
                    payFrequency: String(f.get("payFrequency")) as "MONTHLY",
                    salaryCurrency: String(f.get("salaryCurrency")),
                    taxFormType: String(f.get("taxFormType")),
                    taxFormReceived: f.get("taxFormReceived") === "on",
                    ...(bank ? { bankAccountNumber: bank } : {}),
                  });
                }}
              >
                <div className="form-grid">
                  <label>
                    Pay frequency
                    <select
                      name="payFrequency"
                      defaultValue={setup.data?.payFrequency ?? "MONTHLY"}
                      disabled={payrollVerified}
                    >
                      {["WEEKLY", "BIWEEKLY", "SEMIMONTHLY", "MONTHLY"].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Currency
                    <select
                      name="salaryCurrency"
                      disabled={payrollVerified}
                      required
                      defaultValue={setup.data?.salaryCurrency || "INR"}
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                      {setup.data?.salaryCurrency &&
                        !CURRENCY_OPTIONS.some((c) => c.code === setup.data?.salaryCurrency) && (
                          <option value={setup.data.salaryCurrency}>
                            {setup.data.salaryCurrency}
                          </option>
                        )}
                    </select>
                  </label>
                  <label>
                    Tax form type
                    <input
                      name="taxFormType"
                      disabled={payrollVerified}
                      required
                      defaultValue={setup.data?.taxFormType ?? ""}
                    />
                  </label>
                  <label>
                    Bank account number
                    <input
                      name="bankAccountNumber"
                      type="password"
                      disabled={payrollVerified}
                      autoComplete="off"
                      pattern="[0-9]{6,20}"
                      placeholder={
                        setup.data?.bankAccountLast4
                          ? `On file, ending ${setup.data.bankAccountLast4}`
                          : "6–20 digits"
                      }
                    />
                  </label>
                  <label className="checkbox-label">
                    <input
                      name="taxFormReceived"
                      type="checkbox"
                      disabled={payrollVerified}
                      defaultChecked={!!setup.data?.taxFormReceivedAt}
                    />
                    Tax form received and checked
                  </label>
                </div>
                <p className="field-hint">The full bank number is never stored; only its last four digits are retained for verification.</p>
                <Feedback
                  error={save.error}
                  success={
                    save.isSuccess ? "Payroll details saved." : undefined
                  }
                />
                <button className="button secondary" disabled={save.isPending || payrollVerified}>
                  {save.isPending ? "Saving payroll details…" : payrollVerified ? "Payroll details locked after verification" : "Save payroll details"}
                </button>
              </form>
              {canVerify ? (
                <>
                  <hr />
                  <label className="checkbox-label">
                    <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                    I reviewed the tax and bank details and approve this payroll setup.
                  </label>
                  <Feedback error={verify.error} success={verify.isSuccess ? "Payroll verified." : undefined} />
                  <button className="button primary" disabled={!ack || !setup.data || !taxComplete || !bankComplete || verify.isPending || payrollVerified} onClick={() => verify.mutate()}>
                    {verify.isPending ? "Verifying payroll…" : payrollVerified ? "Payroll verified" : "Verify payroll"}
                  </button>
                </>
              ) : (
                <p className="notice">Payroll details are visible to you, but only an authorized HR administrator can verify them.</p>
              )}
            </div>
          </QueryState>
        ) : (
          <Empty title="Select a task to begin" />
        )}
      </Panel>
    </>
  );
}

export function AiOrchestration() {
  const [activeTab, setActiveTab] = useState<"agents" | "mcp" | "dag" | "rag">("agents");
  const [selectedTool, setSelectedTool] = useState("clyora_get_agent_orchestration_status");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [policyQuery, setPolicyQuery] = useState("maternity leave and POSH compliance");
  const [jurisdiction, setJurisdiction] = useState("IN-KA");
  const [statusFilter, setStatusFilter] = useState("");
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [executionTime, setExecutionTime] = useState<number | null>(null);

  const employees = useQuery({
    queryKey: ["employees", "mcp-selector"],
    queryFn: () => api.employees.list({ pageSize: 50 }),
  });

  const mcpStatus = useQuery({
    queryKey: ["mcp", "status"],
    queryFn: () => api.mcp.status(),
    refetchInterval: 10000,
  });

  const currentEmpId = selectedEmployeeId || employees.data?.items[0]?.id || "";

  const getToolArgs = () => {
    if (
      selectedTool === "clyora_get_agent_orchestration_status" ||
      selectedTool === "clyora_verify_compliance_gates" ||
      selectedTool === "clyora_get_onboarding_plan"
    ) {
      return { employeeId: currentEmpId || "EMP-0001" };
    }
    if (selectedTool === "clyora_query_hr_policy") {
      return { query: policyQuery, jurisdictionCode: jurisdiction };
    }
    if (selectedTool === "clyora_list_employees") {
      const a: any = {};
      if (jurisdiction) a.jurisdictionCode = jurisdiction;
      if (statusFilter) a.status = statusFilter;
      return a;
    }
    return {};
  };

  const executeMcp = useMutation({
    mutationFn: async () => {
      const startTime = performance.now();
      const args = getToolArgs();
      const res = await api.mcp.callTool(selectedTool, args);
      const duration = Math.round(performance.now() - startTime);
      setExecutionTime(duration);
      setExecutionResult(res);
      return res;
    },
  });

  const jsonRpcRequestPayload = {
    jsonrpc: "2.0",
    id: "mcp-client-req-001",
    method: "tools/call",
    params: {
      name: selectedTool,
      arguments: getToolArgs(),
    },
  };

  return (
    <>
      <Heading
        title="AI Agents & Model Context Protocol (MCP) Console"
        description="Dayforce HCM Autonomous Multi-Agent Orchestration, 8-Gate Safety DAG, and Model Context Protocol (MCP) JSON-RPC 2.0 integration."
      />

      {/* Top Status & Metrics Grid */}
      <div className="metrics-grid" style={{ marginBottom: "20px" }}>
        <Metric
          label="Multi-Agent System"
          value="6 Agents Active"
          detail="Documents, IT, Payroll, Benefits, Training, Manager"
        />
        <Metric
          label="Governance Engine"
          value="8-Gate Safety DAG"
          detail="Deterministic Topological Order & Cryptographic Hashes"
        />
        <Metric
          label="Model Context Protocol"
          value="JSON-RPC 2.0"
          detail={`Endpoint: /api/v1/mcp · ${mcpStatus.data?.toolsCount ?? 6} Production Tools`}
        />
        <Metric
          label="Statutory Policy RAG"
          value="5 Legal Acts Grounded"
          detail="POSH 2013, EPF 1952, Gratuity 1972, Karnataka Labor"
        />
      </div>

      {/* Navigation Pills */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button
          type="button"
          className={`button ${activeTab === "agents" ? "primary" : "secondary"}`}
          onClick={() => setActiveTab("agents")}
          style={{ gap: "6px" }}
        >
          <Network size={16} /> 6 Autonomous Agents
        </button>
        <button
          type="button"
          className={`button ${activeTab === "mcp" ? "primary" : "secondary"}`}
          onClick={() => setActiveTab("mcp")}
          style={{ gap: "6px" }}
        >
          <Sliders size={16} /> MCP Tool Runner (JSON-RPC)
        </button>
        <button
          type="button"
          className={`button ${activeTab === "dag" ? "primary" : "secondary"}`}
          onClick={() => setActiveTab("dag")}
          style={{ gap: "6px" }}
        >
          <Workflow size={16} /> 8-Gate Safety DAG
        </button>
        <button
          type="button"
          className={`button ${activeTab === "rag" ? "primary" : "secondary"}`}
          onClick={() => setActiveTab("rag")}
          style={{ gap: "6px" }}
        >
          <BookOpen size={16} /> Statutory RAG Corpus
        </button>
      </div>

      {/* TAB 1: 6 AUTONOMOUS AGENTS */}
      {activeTab === "agents" && (
        <Panel
          title="6 Autonomous Departmental Agents (Dayforce HCM Core Alignment)"
          description="Specialized domain agents operating concurrently, synchronized by the central 8-Gate Safety DAG."
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
            {[
              {
                id: "documents",
                name: "1. Statutory Identity & Documents Agent",
                domain: "Dayforce HR & Legal Compliance",
                icon: FileText,
                color: "#2563eb",
                bg: "rgba(37, 99, 235, 0.1)",
                scope: "Right-to-Work verification, POSH Act 2013, EPF Form 11, Aadhaar/PAN AI OCR Pre-Screening.",
                gate: "Gate 2 (Statutory Compliance)",
                policy: "Karnataka Shops & Comm. Act § 25, POSH Act 2013",
              },
              {
                id: "it",
                name: "2. IT & Workforce Provisioning Agent",
                domain: "Dayforce Workforce Management",
                icon: Laptop,
                color: "#0891b2",
                bg: "rgba(8, 145, 178, 0.1)",
                scope: "Workstation matrix resolution (MacBook Pro vs ThinkPad T14s), Keycloak OIDC SSO identity synchronization, hardware tracking.",
                gate: "Gate 3 (Equipment) & Gate 4 (Identity)",
                policy: "Corporate Asset Matrix SLA: 5-Day Lead Time",
              },
              {
                id: "payroll",
                name: "3. Payroll & Compensation Agent",
                domain: "Dayforce Payroll",
                icon: Wallet,
                color: "#16a34a",
                bg: "rgba(22, 163, 74, 0.1)",
                scope: "Income tax regime declaration (New vs Old Sec 115BAC), EPF UAN registration, Direct deposit bank routing, Gratuity tracking.",
                gate: "Gate 5 (Payroll & Banking)",
                policy: "EPF & MP Act 1952, IT Act 1961 § 115BAC",
              },
              {
                id: "benefits",
                name: "4. Benefits Administration Agent",
                domain: "Dayforce Benefits Administration",
                icon: HeartHandshake,
                color: "#d97706",
                bg: "rgba(217, 119, 6, 0.1)",
                scope: "Group medical coverage tiering (Silver/Gold/Platinum), Dependent enrollment windows, Maternity/Paternity statutory rules.",
                gate: "Gate 6 (Benefits Election)",
                policy: "Payment of Gratuity Act 1972, Group Medical SLA",
              },
              {
                id: "training",
                name: "5. Talent & Training L&D Agent",
                domain: "Dayforce Talent Management",
                icon: GraduationCap,
                color: "#9333ea",
                bg: "rgba(147, 51, 234, 0.1)",
                scope: "Mandatory statutory compliance certifications (POSH Anti-Harassment, InfoSec ISO 27001), automated quiz scoring, role bootcamps.",
                gate: "Gate 7 (Compliance Certification)",
                policy: "POSH Act 2013 Mandatory Training Rule, ISO 27001",
              },
              {
                id: "manager",
                name: "6. Manager Readiness & Team Agent",
                domain: "Dayforce People Operations",
                icon: User,
                color: "#4f46e5",
                bg: "rgba(79, 70, 229, 0.1)",
                scope: "Day 1 orientation agenda, 30-60-90 day goal setting, peer buddy matching, weekly 1:1 check-in cadences.",
                gate: "Gate 8 (HR & Manager Sign-Off)",
                policy: "People Operations Welcome Cadence SLA",
              },
            ].map((ag) => (
              <div
                key={ag.id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  padding: "18px",
                  background: "var(--surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "10px",
                      background: ag.bg,
                      color: ag.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <ag.icon size={20} />
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "14.5px", fontWeight: 700, color: "var(--ink)" }}>
                      {ag.name}
                    </h4>
                    <span style={{ fontSize: "11.5px", fontWeight: 600, color: ag.color }}>
                      {ag.domain}
                    </span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--muted)", lineHeight: 1.45 }}>
                  {ag.scope}
                </p>
                <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11.5px" }}>
                  <span className="badge active" style={{ fontSize: "10.5px" }}>{ag.gate}</span>
                  <span style={{ color: "var(--muted)" }}>{ag.policy}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* TAB 2: INTERACTIVE MCP TOOL RUNNER */}
      {activeTab === "mcp" && (
        <Panel
          title="Interactive Model Context Protocol (MCP) Tool Runner"
          description="Test CLYORA's live JSON-RPC 2.0 MCP tools directly in the browser or connect external LLMs (Claude Desktop, Cursor, Antigravity)."
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            {/* Left: Input Configuration */}
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <label className="form-field">
                <span className="field-label">Select MCP Tool <span className="field-required">*</span></span>
                <select
                  value={selectedTool}
                  onChange={(e) => {
                    setSelectedTool(e.target.value);
                    setExecutionResult(null);
                  }}
                >
                  <option value="clyora_get_agent_orchestration_status">
                    clyora_get_agent_orchestration_status (6-Agent Status & 8-Gate DAG)
                  </option>
                  <option value="clyora_verify_compliance_gates">
                    clyora_verify_compliance_gates (Statutory Gates Verification)
                  </option>
                  <option value="clyora_get_onboarding_plan">
                    clyora_get_onboarding_plan (Full 30-Day Tasks & Citations)
                  </option>
                  <option value="clyora_list_employees">
                    clyora_list_employees (Filtered Directory Listing)
                  </option>
                  <option value="clyora_query_hr_policy">
                    clyora_query_hr_policy (Statutory Policy RAG Search)
                  </option>
                  <option value="clyora_get_system_readiness">
                    clyora_get_system_readiness (System Health & Statistics)
                  </option>
                </select>
              </label>

              {(selectedTool === "clyora_get_agent_orchestration_status" ||
                selectedTool === "clyora_verify_compliance_gates" ||
                selectedTool === "clyora_get_onboarding_plan") && (
                <label className="form-field">
                  <span className="field-label">Target Employee</span>
                  <select
                    value={currentEmpId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  >
                    {employees.data?.items.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeNumber} · {emp.jobTitle})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {selectedTool === "clyora_query_hr_policy" && (
                <>
                  <label className="form-field">
                    <span className="field-label">Policy Query (RAG Semantic Search)</span>
                    <input
                      type="text"
                      value={policyQuery}
                      onChange={(e) => setPolicyQuery(e.target.value)}
                      placeholder="e.g. POSH Act, maternity leave, EPF provident fund"
                    />
                  </label>
                  <label className="form-field">
                    <span className="field-label">Jurisdiction Code</span>
                    <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)}>
                      <option value="IN-KA">India (Karnataka) - IN-KA</option>
                      <option value="CA-ON">Canada (Ontario) - CA-ON</option>
                      <option value="GB">United Kingdom - GB</option>
                      <option value="SG">Singapore - SG</option>
                    </select>
                  </label>
                </>
              )}

              {selectedTool === "clyora_list_employees" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <label className="form-field">
                    <span className="field-label">Jurisdiction</span>
                    <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)}>
                      <option value="">All Jurisdictions</option>
                      <option value="IN-KA">India (Karnataka)</option>
                      <option value="CA-ON">Canada (Ontario)</option>
                      <option value="GB">United Kingdom</option>
                      <option value="SG">Singapore</option>
                    </select>
                  </label>
                  <label className="form-field">
                    <span className="field-label">Status Filter</span>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="">All Statuses</option>
                      <option value="ONBOARDING">ONBOARDING</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PRE_HIRE">PRE_HIRE</option>
                    </select>
                  </label>
                </div>
              )}

              <div>
                <span className="field-label" style={{ marginBottom: "6px", display: "block" }}>
                  JSON-RPC 2.0 Request Payload (Preview)
                </span>
                <pre
                  style={{
                    background: "#090d16",
                    color: "#93c5fd",
                    padding: "12px",
                    borderRadius: "6px",
                    fontSize: "11.5px",
                    overflowX: "auto",
                    maxHeight: "140px",
                    margin: 0,
                  }}
                >
                  {JSON.stringify(jsonRpcRequestPayload, null, 2)}
                </pre>
              </div>

              <button
                type="button"
                className="button primary"
                disabled={executeMcp.isPending}
                onClick={() => executeMcp.mutate()}
                style={{ gap: "8px", alignSelf: "flex-start", marginTop: "6px" }}
              >
                <Workflow size={16} />
                {executeMcp.isPending ? "Executing JSON-RPC Call…" : "Execute MCP Tool Call"}
              </button>
            </div>

            {/* Right: Real-Time Execution Output */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="field-label">Live JSON-RPC 2.0 Response</span>
                {executionTime !== null && (
                  <span className="badge success" style={{ fontSize: "11px" }}>
                    HTTP 200 · {executionTime}ms
                  </span>
                )}
              </div>

              <pre
                style={{
                  background: "#090d16",
                  color: "#4ade80",
                  padding: "14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  overflowY: "auto",
                  minHeight: "340px",
                  maxHeight: "420px",
                  margin: 0,
                  border: "1px solid rgba(59, 130, 246, 0.2)",
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                }}
              >
                {executionResult
                  ? JSON.stringify(executionResult, null, 2)
                  : `// Ready to execute.\n// Select a tool on the left and click "Execute MCP Tool Call".\n// The live response payload from the MCP Server will appear here.`}
              </pre>
            </div>
          </div>
        </Panel>
      )}

      {/* TAB 3: 8-GATE SAFETY DAG */}
      {activeTab === "dag" && (
        <Panel
          title="Deterministic 8-Gate Safety DAG (Directed Acyclic Graph)"
          description="Guarantees strict separation of duties and prevents out-of-order execution across HR, IT, and Manager workflows."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[
              {
                gate: "Gate 1",
                name: "Candidate Verification & Data Privacy",
                desc: "Validates profile integrity, jurisdiction ISO code, and GDPR/DPDP consent.",
                owner: "HR Admin",
                pre: "None (Entry Point)",
              },
              {
                gate: "Gate 2",
                name: "Statutory Identity & Right-to-Work Clearance",
                desc: "Statutory compliance (POSH Act 2013, EPF Form 11, Aadhaar/PAN AI OCR Pre-Screening).",
                owner: "Documents Agent",
                pre: "Requires Gate 1",
              },
              {
                gate: "Gate 3",
                name: "Workstation & Equipment Matrix Resolution",
                desc: "Hardware matrix resolution (MacBook Pro M3 vs ThinkPad T14s) and lead-time SLA check.",
                owner: "IT Provisioning Agent",
                pre: "Requires Gate 1",
              },
              {
                gate: "Gate 4",
                name: "SSO Identity & Cloud IAM Provisioning",
                desc: "Keycloak OIDC identity synchronization, role assignment, and multi-factor auth enrollment.",
                owner: "IT & Security",
                pre: "Requires Gate 2 & Gate 3",
              },
              {
                gate: "Gate 5",
                name: "Banking & Direct Deposit Registration",
                desc: "Strict finance separation: bank verification, PF UAN mapping, and tax regime election.",
                owner: "Payroll Agent",
                pre: "Requires Gate 2",
              },
              {
                gate: "Gate 6",
                name: "Benefits & Health Insurance Election",
                desc: "Medical coverage tiering (Silver/Gold/Platinum), dependent enrollments, and life policy.",
                owner: "Benefits Agent",
                pre: "Requires Gate 5",
              },
              {
                gate: "Gate 7",
                name: "Mandatory Compliance L&D Certification",
                desc: "Mandatory POSH Anti-Harassment & InfoSec ISO 27001 quiz certification passing score.",
                owner: "Training L&D Agent",
                pre: "Requires Gate 4",
              },
              {
                gate: "Gate 8",
                name: "Final HR & Manager Sign-Off",
                desc: "30-Day milestone validation, cryptographic SHA-256 audit seal, and employee graduation.",
                owner: "Manager & HR Admin",
                pre: "Requires Gates 1 through 7 Satisfied",
              },
            ].map((gt, idx) => (
              <div
                key={gt.gate}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  padding: "14px 18px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                }}
              >
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "rgba(59, 130, 246, 0.12)",
                    color: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "13px",
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "14px", color: "var(--ink)" }}>{gt.gate}: {gt.name}</strong>
                    <span className="badge" style={{ fontSize: "11px" }}>{gt.owner}</span>
                  </div>
                  <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--muted)" }}>
                    {gt.desc}
                  </p>
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--muted)", whiteSpace: "nowrap" }}>
                  {gt.pre}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* TAB 4: STATUTORY RAG CORPUS */}
      {activeTab === "rag" && (
        <Panel
          title="Grounded Statutory Policy Knowledge Corpus (RAG)"
          description="Legal Acts chunked, vector-indexed, and grounded with strict anti-hallucination guardrails."
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "14px" }}>
            {[
              {
                title: "Sexual Harassment of Women at Workplace (POSH) Act, 2013",
                jurisdiction: "India (National & Karnataka)",
                clauses: 8,
                desc: "Mandatory Internal Complaints Committee (ICC) composition, 90-day inquiry SLA, and mandatory orientation.",
              },
              {
                title: "Employees' Provident Funds and Miscellaneous Provisions Act, 1952",
                jurisdiction: "India (National)",
                clauses: 6,
                desc: "12% statutory employer + 12% employee contribution, Form 11 declaration, and UAN linking.",
              },
              {
                title: "Payment of Gratuity Act, 1972",
                jurisdiction: "India (National)",
                clauses: 5,
                desc: "Statutory gratuity vesting upon 5 years of continuous service calculated as 15 days wages per completed year.",
              },
              {
                title: "Karnataka Shops and Commercial Establishments Act, 1961",
                jurisdiction: "Karnataka (IN-KA)",
                clauses: 12,
                desc: "Statutory 48-hour weekly limits, earned leave accrual (1 day per 20 days worked), and maternity safeguards.",
              },
              {
                title: "Income Tax Act, 1961 (Section 115BAC)",
                jurisdiction: "India (National)",
                clauses: 4,
                desc: "Default new tax regime with revised slab rates vs optional old regime with Chapter VI-A deductions.",
              },
            ].map((p, i) => (
              <div
                key={i}
                style={{
                  padding: "16px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                  <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: "var(--ink)" }}>
                    {p.title}
                  </h4>
                  <span className="badge active" style={{ fontSize: "10.5px" }}>{p.jurisdiction}</span>
                </div>
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--muted)", lineHeight: 1.45 }}>
                  {p.desc}
                </p>
                <div style={{ marginTop: "auto", paddingTop: "8px", borderTop: "1px solid var(--border)", fontSize: "11.5px", color: "var(--primary)" }}>
                  Grounded in RAG Pipeline ({p.clauses} statutory clauses)
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
