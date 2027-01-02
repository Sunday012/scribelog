import { isRootWorkspace, type WorkspaceIdentity, type WorkspaceLevel } from "./data";

export type RecordStatus = "Active" | "Draft" | "Pending" | "Approved" | "On leave" | "Closed";

export interface WorkflowDefinition {
  id: string;
  label: string;
  description: string;
  levels?: WorkspaceLevel[];
}

export interface ModuleRecord {
  id: string;
  workspaceCode?: string;
  page: string;
  workflow: string;
  title: string;
  reference: string;
  unit: string;
  status: RecordStatus;
  date: string;
  detail: string;
  fields?: Record<string, string>;
  memberId?: string;
  departmentId?: string;
  appointmentId?: string;
  attachment?: string;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  page: string;
  detail: string;
  occurredAt: string;
}

const allLevels: WorkspaceLevel[] = ["Headquarters", "Branch"];

export const moduleWorkflows: Record<string, WorkflowDefinition[]> = {
  Organisation: [
    { id: "hq", label: "Main branch profile", description: "General and location information", levels: ["Headquarters"] },
    { id: "units", label: "Church units", description: "Create units using your own hierarchy", levels: allLevels },
    { id: "branch", label: "Branch profile", description: "Manage local branch details", levels: ["Branch"] },
    { id: "transfers", label: "Transfers", description: "Unit transfers and approvals", levels: allLevels },
  ],
  People: [
    { id: "members", label: "Members", description: "Full membership register", levels: allLevels },
    { id: "communicants", label: "Communicants", description: "Communion eligibility and history", levels: allLevels },
    { id: "baptism", label: "Baptism", description: "Baptism records and cards", levels: allLevels },
    { id: "tithers", label: "Tithers", description: "Tither register and cards", levels: allLevels },
    { id: "cards", label: "Cards", description: "Issue and track church cards", levels: allLevels },
    { id: "permits", label: "Permits", description: "ISV/TNL permit records", levels: allLevels },
    { id: "marriage", label: "Marriage licences", description: "Applications and issued licences", levels: allLevels },
    { id: "departments", label: "Departments", description: "Selection and appointments", levels: allLevels },
  ],
  "Staff & roles": [
    { id: "staff", label: "Staff registry", description: "Ministers, officers and staff", levels: allLevels },
    { id: "appointments", label: "Appointments", description: "Apostles, pastors and officers", levels: allLevels },
    { id: "ordination", label: "Ordination", description: "Ordination records for ministers", levels: allLevels },
    { id: "roles", label: "Roles", description: "Council, supervisor and admin roles", levels: allLevels },
    { id: "leave", label: "Leave", description: "Sick and sabbatical leave", levels: allLevels },
    { id: "discipline", label: "Disciplinary actions", description: "Suspension and termination", levels: allLevels },
    { id: "shifts", label: "Shift management", description: "Schedules and transfer reports", levels: allLevels },
    { id: "payroll", label: "Payroll", description: "Minister and staff payroll", levels: ["Headquarters"] },
    { id: "retirement", label: "Retirement", description: "Retirement workflow", levels: ["Headquarters"] },
  ],
  "Ministry plan": [
    { id: "drafts", label: "Monthly drafts", description: "Plan services and ministry activity", levels: allLevels },
    { id: "reports", label: "Plan reports", description: "Submit and review completed plans", levels: allLevels },
  ],
  Attendance: [
    { id: "services", label: "Service logs", description: "Service attendance registers", levels: allLevels },
    { id: "meetings", label: "Meeting attendance", description: "Council and staff attendance", levels: allLevels },
    { id: "staff", label: "Staff attendance", description: "Shifts and self attendance", levels: allLevels },
  ],
  Finance: [
    { id: "account-book", label: "Account book", description: "Income, expenses and journal entries", levels: allLevels },
    { id: "payments", label: "Payments", description: "Record and approve payments", levels: ["Headquarters"] },
    { id: "subaccounts", label: "Sub-accounts", description: "Create and reconcile sub-accounts", levels: ["Headquarters"] },
    { id: "returns", label: "Returns", description: "Monthly financial returns", levels: allLevels },
  ],
  Assets: [
    { id: "land", label: "Land", description: "Owned and rented land", levels: allLevels },
    { id: "buildings", label: "Church Building", description: "Church buildings and ownership", levels: allLevels },
    { id: "mission-houses", label: "Mission House", description: "Mission house registry", levels: allLevels },
    { id: "other-buildings", label: "Other Buildings", description: "Offices, halls and other buildings", levels: allLevels },
    { id: "inventory", label: "Inventory", description: "Equipment and consumables", levels: allLevels },
  ],
  Meetings: [
    { id: "minutes", label: "Minutes book", description: "Meeting minutes and resolutions", levels: allLevels },
    { id: "attendance", label: "Attendance register", description: "Participants and apologies", levels: allLevels },
  ],
  Events: [
    { id: "events", label: "Manage events", description: "Event details and venues", levels: allLevels },
    { id: "calendar", label: "Calendar", description: "Shared ministry calendar", levels: allLevels },
    { id: "order", label: "Programme OOS", description: "Order of service programmes", levels: allLevels },
  ],
  "Record book": [
    { id: "prophecies", label: "Prophecies", description: "Text, PDF and audio records", levels: allLevels },
    { id: "teachings", label: "Teachings & sermons", description: "Teaching and sermon archive", levels: allLevels },
    { id: "announcements", label: "Announcements", description: "Church announcements", levels: allLevels },
  ],
  Documents: [
    { id: "documents", label: "Documents", description: "PDF and office files", levels: allLevels },
    { id: "images", label: "Images", description: "Church image archive", levels: allLevels },
    { id: "audio", label: "Audio", description: "Sermons and prophecy audio", levels: allLevels },
  ],
  Sanctions: [
    { id: "cases", label: "Sanction cases", description: "Cases, decisions and outcomes", levels: allLevels },
    { id: "types", label: "Sanction types", description: "Configurable sanction categories", levels: allLevels },
  ],
  "Reports & returns": [
    { id: "operational", label: "Operational reports", description: "Unit, people and activity reports", levels: allLevels },
    { id: "financial", label: "Financial returns", description: "Monthly return submissions", levels: allLevels },
    { id: "transfers", label: "Transfer reports", description: "People and minister movements", levels: allLevels },
  ],
  "Activity audit": [
    { id: "audit", label: "Audit trail", description: "Who changed what and when", levels: allLevels },
  ],
};

export function workflowsFor(page: string, workspace: WorkspaceIdentity, available?: string[]) {
  const definitions = moduleWorkflows[page] ?? [];
  if (available) return definitions.filter(({ id }) => available.includes(id));
  const root = isRootWorkspace(workspace);
  return definitions.filter((workflow) => {
    if (workflow.id === "cards") return false;
    if (page !== "Organisation") {
      const level = workspace.level;
      const legacy = ["Field", "Area", "District", "Assembly"].includes(level);
      const effectiveLevel = legacy ? ({ Field: "Headquarters", Area: "Branch", District: "Branch", Assembly: "Branch" } as Record<string, string>)[level] : root ? "Headquarters" : "Branch";
      return !workflow.levels || workflow.levels.includes(effectiveLevel);
    }
    if (workflow.id === "hq") return root;
    if (workflow.id === "branch") return !root;
    return true;
  }).map((workflow) => workflow.id === "permits"
    ? { ...workflow, label: "Permits & cards", description: "ISV/TNL permits and church cards" } : workflow);
}

export const seedModuleRecords: ModuleRecord[] = [
  { id: "rec-1", page: "Organisation", workflow: "units", title: "Grace Community Branch", reference: "UNIT-0024", unit: "Central Main Branch", status: "Active", date: "2026-12-02", detail: "Lead: Pastor M. Osei · Connected to the main branch", createdAt: "2026-12-02T09:00:00.000Z" },
  { id: "rec-2", page: "People", workflow: "members", title: "Michael A. Osei", reference: "SL-00412", unit: "Grace Community Branch", status: "Active", date: "2026-11-20", detail: "Lead Pastor", createdAt: "2026-11-20T10:00:00.000Z" },
  { id: "rec-3", page: "Staff & roles", workflow: "leave", title: "Daniel Chukwu", reference: "LEAVE-019", unit: "Grace Community Branch", status: "On leave", date: "2026-12-06", detail: "Sabbatical leave · 30 days", createdAt: "2026-12-06T13:30:00.000Z" },
  { id: "rec-4", page: "Finance", workflow: "returns", title: "October monthly return", reference: "RET-2026-10", unit: "Central Main Branch", status: "Approved", date: "2026-11-05", detail: "₦8,420,000 · 91% submitted", createdAt: "2026-11-05T08:15:00.000Z" },
  { id: "rec-5", page: "Assets", workflow: "buildings", title: "Main branch worship centre", reference: "AST-0012", unit: "Central Main Branch", status: "Active", date: "2026-10-12", detail: "Church building · Owned", fields: { "Asset type": "Church Building", Ownership: "Owned", Location: "Main campus" }, createdAt: "2026-10-12T11:00:00.000Z" },
  { id: "rec-6", page: "Meetings", workflow: "minutes", title: "Council meeting", reference: "MIN-0082", unit: "Central Main Branch", status: "Approved", date: "2026-12-08", detail: "12 resolutions · 24 attendees", attachment: "council-minutes.pdf", createdAt: "2026-12-08T16:00:00.000Z" },
  { id: "rec-7", page: "Events", workflow: "order", title: "End-of-year Thanksgiving", reference: "OOS-1209", unit: "All branches", status: "Draft", date: "2026-12-22", detail: "Programme order of service", createdAt: "2026-12-09T08:30:00.000Z" },
  { id: "rec-8", page: "Record book", workflow: "prophecies", title: "Convention prophecy", reference: "PRO-0031", unit: "Central Main Branch", status: "Approved", date: "2026-11-28", detail: "Text and audio record", attachment: "convention-prophecy.mp3", createdAt: "2026-11-28T14:00:00.000Z" },
  { id: "rec-9", page: "Sanctions", workflow: "cases", title: "Pastoral review case", reference: "SAN-0017", unit: "Grace Community Branch", status: "Pending", date: "2026-12-07", detail: "Awaiting council review", createdAt: "2026-12-07T09:45:00.000Z" },
];

export const seedAuditEntries: AuditEntry[] = [
  { id: "audit-1", action: "Approved return", actor: "Samuel Iju", page: "Finance", detail: "October field return · RET-2026-10", occurredAt: "2026-12-09T10:42:00.000Z" },
  { id: "audit-2", action: "Created meeting minutes", actor: "Grace Oluwaseun", page: "Meetings", detail: "Council meeting · MIN-0082", occurredAt: "2026-12-09T09:16:00.000Z" },
  { id: "audit-3", action: "Updated staff leave", actor: "Samuel Iju", page: "Staff & roles", detail: "Daniel Chukwu · LEAVE-019", occurredAt: "2026-12-08T15:30:00.000Z" },
];
