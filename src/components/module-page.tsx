import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { PillSelect } from "./ui/pill-select";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, BookOpenCheck, Boxes, Check, ChevronRight, Download, FileAudio, FileDown, FileText, Filter, History, Network, Paperclip, Plus, Search, ShieldCheck, Trash2, UsersRound, X } from "lucide-react";
import { defaultHierarchyLevels, isRootWorkspace, type HierarchyLevel, type WorkspaceIdentity } from "@/lib/data";
import { workflowsFor, type AuditEntry, type ModuleRecord, type RecordStatus, type WorkflowDefinition } from "@/lib/workflows";
import { cn } from "@/lib/utils";
import { hierarchyLevelForDisplay, recordFieldLabel, workspaceLevelLabel } from "@/lib/display-labels";
import { useAppStore } from "@/store/app-store";
import { isSupabaseConfigured, loadWorkspaceRecords, loadWorkspaceHierarchy, saveWorkspaceHierarchy, uploadRecordAttachment } from "@/lib/supabase";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "./ui/sheet";
import { GeneralInformation } from "./workspace-church-profile";
import { AssetPhotoButton, AssetPhotoField } from "./asset-photo";
import { storeAssetPhoto } from "@/lib/asset-photos";
import { StaffCategories, staffActions } from "./staff-categories";
import { StaffAppointmentDialog, type SaveStaffAppointment } from "./staff-roster";
import { LinkedStaffDialog } from "./linked-staff-dialog";
import { appointmentPersonId, staffPersonKey, staffRoster } from "@/lib/staff-roster";

import { approveConnectedRecord, createConnectedRecord, readConnectedRecords, updateConnectedAppointment, type ConnectedRecordsResult } from "@/lib/connected-records";

const pageCopy: Record<string, { title: string; description: string; action: string }> = {
  Organisation: { title: "Church organisation", description: "Define your own structure, then manage your main branch, other church units and transfers.", action: "Add church unit" },
  People: { title: "Membership", description: "Manage membership registers and records.", action: "Add member record" },
  "Staff & roles": { title: "Staff, ministers & roles", description: "Manage staff records and responsibilities.", action: "Add record" },
  "Ministry plan": { title: "Ministry plan", description: "Draft monthly plans, coordinate programmes and submit reports.", action: "New plan" },
  Attendance: { title: "Attendance", description: "Capture service, meeting and staff attendance across the connected church.", action: "Take attendance" },
  Finance: { title: "Finance", description: "Account books, payments, sub-accounts and monthly returns.", action: "New transaction" },
  Assets: { title: "Assets & inventory", description: "Land, buildings, mission houses and local inventory.", action: "Add asset" },
  Meetings: { title: "Meetings", description: "Minutes books, resolutions and attendance registers.", action: "New meeting" },
  Events: { title: "Events & calendar", description: "Manage events, shared calendars and programme orders of service.", action: "Add event" },
  "Record book": { title: "Record book", description: "A secure archive for prophecies, teachings, sermons and announcements.", action: "Add record" },
  Documents: { title: "Documents & media", description: "Store documents, images, sermon audio and prophecy recordings.", action: "Upload file" },
  Sanctions: { title: "Sanctions", description: "Manage sanction cases, outcomes and configurable sanction types.", action: "Open case" },
  "Reports & returns": { title: "Reports & returns", description: "Operational reports, financial returns and transfer reports.", action: "Create report" },
  "Activity audit": { title: "Activity audit", description: "A traceable history of important changes across the workspace.", action: "Print audit" },
};

const statuses: RecordStatus[] = ["Draft", "Pending", "Active", "Approved", "On leave", "Closed"];

function recordInWorkspace(record: ModuleRecord, workspace: WorkspaceIdentity) {
  if (record.workspaceCode) return record.workspaceCode === workspace.code;
  if (isSupabaseConfigured || workspace.code.startsWith("preview-")) return false;
  if (["All branches", "All assemblies", workspace.name].includes(record.unit)) return true;
  if (!isRootWorkspace(workspace)) return false;
  return record.id.startsWith("rec-") || record.unit === "Ondo Field";
}

function formatUnitLevel(record: ModuleRecord, levels: HierarchyLevel[]) {
  const level = levels.find((item) => item.id === record.fields?.["Level ID"]);
  if (!level || !record.fields) return record;
  const fields: Record<string, string> = { ...record.fields, "Structure level": level.name };
  delete fields["Level ID"];
  delete fields["Parent ID"];
  const context = [level.name];
  if (fields["Reports to"] && fields["Reports to"] !== "—") context.push(`Reports to ${fields["Reports to"]}`);
  if (fields.Leader && fields.Leader !== "—") context.push(`Lead: ${fields.Leader}`);
  return { ...record, fields, detail: context.join(" · ") };
}

function useOrganisationData(enabled: boolean, workspaceCode: string) {
  const setHierarchy = useAppStore((state) => state.setHierarchy);
  const [remote, setRemote] = useState<{ records: ModuleRecord[]; error?: string } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    Promise.all([loadWorkspaceHierarchy(workspaceCode), loadWorkspaceRecords(workspaceCode, "Organisation")]).then(([levels, records]) => {
      if (!current) return;
      setHierarchy(workspaceCode, levels ?? defaultHierarchyLevels);
      setRemote({ records });
    }).catch((error: Error) => {
      if (current) setRemote({ records: [], error: error.message });
    });
    return () => { current = false; };
  }, [enabled, workspaceCode, setHierarchy]);

  return remote;
}

function useModuleRecords(enabled: boolean, workspaceCode: string, module: "Assets" | "Staff & roles") {
  const [remote, setRemote] = useState<{ records: ModuleRecord[]; error?: boolean } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    loadWorkspaceRecords(workspaceCode, module).then(
      (records) => { if (current) setRemote({ records }); },
      () => { if (current) setRemote({ records: [], error: true }); },
    );
    return () => { current = false; };
  }, [enabled, workspaceCode, module]);
  return remote;
}

export function ModulePage({ page, staffWorkflow, connectedRecords = false }: { page: string; staffWorkflow?: string; connectedRecords?: boolean }) {
  const copy = pageCopy[page] ?? pageCopy.People;
  const { workspace, authSession, moduleRecords, auditEntries, hierarchyLevels: savedHierarchyLevels, addModuleRecord, updateRecordStatus, updateStaffAppointment } = useAppStore();
  const setActivePage = useAppStore((state) => state.setActivePage);
  const hierarchyLevels = useMemo(() => savedHierarchyLevels.map(hierarchyLevelForDisplay), [savedHierarchyLevels]);
  const [activeWorkflow, setActiveWorkflow] = useState(staffWorkflow ?? "");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [connectedData, setConnectedData] = useState<(ConnectedRecordsResult & { workspace: string }) | null>(null);
  const [recordsError, setRecordsError] = useState("");
  const [approving, setApproving] = useState<string | null>(null);
  const [recordsReload, setRecordsReload] = useState(0);
  const currentData = connectedData?.workspace === workspace.code ? connectedData : null;
  const configurable = connectedRecords && (page === "People" || page === "Staff & roles");
  const availableWorkflows = configurable ? currentData?.workflows : undefined;
  const workflows = useMemo(() => workflowsFor(page, workspace, availableWorkflows), [page, workspace, availableWorkflows]);
  useEffect(() => {
    if (!connectedRecords) return;
    let active = true;
    setRecordsError("");
    void readConnectedRecords(workspace.code, page).then(
      (loaded) => { if (active) setConnectedData({ ...loaded, workspace: workspace.code }); },
      (error: Error) => { if (active) setRecordsError(error.message || "Couldn’t load records."); },
    );
    return () => { active = false; };
  }, [connectedRecords, workspace.code, page, recordsReload]);

  const storeConnectedRecord = (record: ModuleRecord) => setConnectedData((current) => {
    if (!current || current.workspace !== record.workspaceCode) return current;
    const index = current.records.findIndex((item) => item.id === record.id);
    if (index !== -1) return { ...current, records: current.records.map((item) => item.id === record.id ? record : item) };
    const records = [record, ...current.records];
    return { ...current, truncated: current.truncated || records.length > 1000, records: records.slice(0, 1000) };
  });

  const recordsFeedback = connectedRecords && <>
    {!currentData && !recordsError && <p role="status" className="text-sm text-[#65736b]">Loading records…</p>}
    {recordsError && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <span>{recordsError}</span>{!currentData && <button type="button" className="font-semibold underline" onClick={() => setRecordsReload((value) => value + 1)}>Try again</button>}
    </div>}
    {currentData?.truncated && <p role="status" className="rounded-xl border border-[#e6dbbe] bg-[#faf4e6] p-3 text-sm text-[#6d5323]">Showing the latest 1,000 records. Counts, search and exports apply to these records only.</p>}
  </>;
  const [appointmentPerson, setAppointmentPerson] = useState<ModuleRecord | null>(null);
  const appointmentTrigger = useRef<HTMLButtonElement | null>(null);
  const organisation = page === "Organisation";
  const assets = page === "Assets";
  const staff = page === "Staff & roles";
  const cloudRecords = !connectedRecords && (assets || staff) && isSupabaseConfigured && !workspace.code.startsWith("preview-");
  const canAddModuleRecord = !cloudRecords || ["owner", "admin", "editor"].includes(workspace.role);
  const savedRecords = useModuleRecords(cloudRecords, workspace.code, staff ? "Staff & roles" : "Assets");
  const cloudOrganisation = organisation && isSupabaseConfigured;
  const remote = useOrganisationData(cloudOrganisation, workspace.code);
  const pageRecords = useMemo(() => {
    if (connectedRecords) return currentData?.records ?? [];
    const matching = moduleRecords.filter((record) => record.page === page && recordInWorkspace(record, workspace));
    const combined = new Map((assets || staff ? savedRecords : remote)?.records.map((record) => [record.id, record]));
    matching.forEach((record) => combined.set(record.id, record));
    return Array.from(combined.values());
  }, [connectedRecords, currentData, moduleRecords, page, remote, workspace, assets, staff, savedRecords]);
  async function approveRecord(id: string) {
    const record = pageRecords.find((item) => item.id === id);
    if (approving || !record) return;
    setApproving(id);
    try {
      if (connectedRecords) storeConnectedRecord(await approveConnectedRecord(workspace.code, page, id));
      else await updateRecordStatus(record, "Approved");
      toast.success("Record approved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t approve this record.");
    } finally {
      setApproving(null);
    }
  }

  const unitRecords = pageRecords.filter((record) => ["units", "areas", "districts", "assemblies"].includes(record.workflow));
  const organisationReady = !cloudOrganisation || Boolean(remote && !remote.error);
  const mainBranchAssets = assets && isRootWorkspace(workspace);
  const staffCategory = staffWorkflow ? workflows.find((workflow) => workflow.id === staffWorkflow) : undefined;
  const linkedStaff = connectedRecords && staffCategory && ["ordination", "leave", "appointments", "discipline", "retirement"].includes(staffCategory.id);
  const addWorkflows = staffCategory
    ? [staffCategory]
    : mainBranchAssets ? workflows.filter((workflow) => workflow.id !== "inventory") : workflows;
  const visibleWorkflows = mainBranchAssets && !pageRecords.some((record) => record.workflow === "inventory")
    ? addWorkflows : workflows;
  const initialAddWorkflow = addWorkflows.some((workflow) => workflow.id === activeWorkflow)
    ? activeWorkflow : addWorkflows[0]?.id ?? "";
  const canCreate = connectedRecords
    ? Boolean(currentData) && (workspace.role === "owner" || workspace.role === "admin")
    : organisationReady && canAddModuleRecord;
  const canEdit = isRootWorkspace(workspace) && (!isSupabaseConfigured || ["owner", "admin"].includes(workspace.role));

  const selected = workflows.find((workflow) => workflow.id === activeWorkflow) ?? workflows[0];
  const directory = staff ? staffRoster(pageRecords) : [];
  const staffAppointments = staffCategory?.id === "appointments";
  const searchTerm = query.trim().toLowerCase();
  const visiblePeople = directory.filter((person) =>
    (!connectedRecords || staffCategory?.id !== "ordination" || person.workflow === "ordination") &&
    [person.title, person.reference, person.unit, person.detail, person.fields?.Member ?? ""].some((field) => field.toLowerCase().includes(searchTerm))
  );
  const appointments = staffAppointments ? pageRecords.filter((record) => record.workflow === "appointments") : [];
  const staffSourcePage = staffCategory?.id === "staff" || staffCategory?.id === "ordination";
  const currentAppointments = new Map<string, ModuleRecord>();
  for (const appointment of appointments) {
    const personId = appointmentPersonId(appointment);
    if (!personId) continue;
    const current = currentAppointments.get(personId);
    if (!current || appointment.date > current.date ||
      (appointment.date === current.date && appointment.createdAt > current.createdAt)) {
      currentAppointments.set(personId, appointment);
    }
  }
  const openPerson = (person: ModuleRecord, trigger: HTMLButtonElement | null) => {
    appointmentTrigger.current = trigger;
    setAppointmentPerson(person);
  };
  const closePerson = () => {
    setAppointmentPerson(null);
    requestAnimationFrame(() => appointmentTrigger.current?.focus());
  };
  const downloadRecord = async (record: ModuleRecord) => {
    const { downloadSingleRecordPdf } = await import("@/lib/pdf");
    downloadSingleRecordPdf({ record, workspace, generatedBy: authSession?.administrator ?? "Workspace administrator" });
  };
  const saveAppointment: SaveStaffAppointment = async (person, values, existing, draftId) => {
    if (!staffAppointments || !canCreate || !directory.some(({ id }) => id === person.id)) {
      throw new Error("This workspace can’t change this appointment.");
    }
    const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (existing) {
      if (appointmentPersonId(existing) !== person.id) throw new Error("This appointment belongs to someone else.");
      if (connectedRecords) storeConnectedRecord(await updateConnectedAppointment(workspace.code, existing.id, values));
      else await updateStaffAppointment(existing, values);
    } else if (connectedRecords) {
      storeConnectedRecord(await createConnectedRecord(workspace.code, page, {
        workflow: "appointments", ...values, status: "Draft", date,
      }, person.id));
    } else {
      await addModuleRecord({
        page, workflow: "appointments", ...values, unit: person.unit || workspace.name, status: "Draft",
        date,
        fields: { "Staff member": person.title, [staffPersonKey]: person.id },
      }, { id: draftId ?? crypto.randomUUID(), workspaceCode: workspace.code });
    }
  };
  const records = pageRecords.map((record) => formatUnitLevel(record, hierarchyLevels)).filter((record) => {
    const haystack = `${record.title} ${record.reference} ${record.unit} ${record.detail} ${Object.values(record.fields ?? {}).join(" ")}`.toLowerCase();
    return (!selected || record.workflow === selected.id || (selected.id === "units" && ["areas", "districts", "assemblies"].includes(record.workflow))) && haystack.includes(query.toLowerCase());
  });

  const showStaffRoster = staff && (!connectedRecords || staffSourcePage || staffAppointments);
  const summaryRecords = showStaffRoster ? visiblePeople : records;
  const personIds = new Set(directory.map(({ id }) => id));
  const displayedCategoryRecords = staffAppointments
    ? records.filter((record) => !personIds.has(appointmentPersonId(record) ?? ""))
    : records;
  const showStaffCategoryRecords = Boolean(staffCategory && !staffSourcePage && (displayedCategoryRecords.length || (connectedRecords && !staffAppointments)));

  const exportRows = () => {
    const values = records.map((record) => [record.reference, record.title, record.unit, record.status, record.date, record.detail, Object.entries(record.fields ?? {}).filter(([label]) => label !== staffPersonKey).map(([label, value]) => `${recordFieldLabel(label)}: ${value}`).join("; ")]);
    const csvCell = (cell: string) => {
      const text = connectedRecords && /^(?:\s*[=+@-]|[\t\r\n])/u.test(cell) ? "'" + cell : cell;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const csv = [["Reference", "Title", "Unit", "Status", "Date", "Details", "Structured fields"], ...values].map((row) => row.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${page.toLowerCase().replaceAll(" ", "-")}-${activeWorkflow}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (configurable && !currentData) return recordsFeedback;

  if (staff && !staffWorkflow) {
    const counts = Object.fromEntries(workflows.map(({ id }) => [
      id, id === "staff" ? directory.length : pageRecords.filter((record) => record.workflow === id).length,
    ]));
    return <>
      {recordsFeedback}
      <StaffCategories level={workspace.level} workflows={workflows} counts={counts}
        loading={connectedRecords ? !currentData : cloudRecords && !savedRecords} unavailable={Boolean(savedRecords?.error)} />
    </>;
  }

  const staffBackClass = "inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-[var(--brand)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
  const backToStaff = staffCategory?.id === "ordination" ? (
    <Link to="/staff/$workflow" params={{ workflow: "staff" }} className={staffBackClass}>
      <ArrowLeft aria-hidden className="size-4" />Back to Staff registry
    </Link>
  ) : (
    <Link to="/staff" className={staffBackClass}>
      <ArrowLeft aria-hidden className="size-4" />Back to Staff &amp; roles
    </Link>
  );

  if (staff && !staffCategory) {
    return <div className="space-y-4">
      {backToStaff}
      <h2 className="font-display text-2xl font-semibold text-[#17271f]">Category unavailable</h2>
      <p className="text-sm text-[#65736b]">This category is not available in this workspace.</p>
    </div>;
  }

  if (page === "Activity audit") {
    if (connectedRecords && !currentData) return recordsFeedback;
    return <AuditPage query={query} setQuery={setQuery} entries={connectedRecords ? currentData?.entries ?? [] : auditEntries}
      workspace={workspace} generatedBy={authSession?.administrator ?? "Workspace administrator"} />;
  }

  const detail = staffCategory ?? workflows.find(({ id }) => id === activeWorkflow);
  if (!staff && !detail && visibleWorkflows.length) {
    return <div className="space-y-6">
      <section>
        <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]">
          <span aria-hidden className="h-px w-5 bg-[var(--brand)]" />{workspaceLevelLabel(workspace.level)} workspace
        </p>
        <h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">{copy.title}</h2>
        <p className="mt-1.5 text-sm text-[#65736b]">{copy.description}</p>
      </section>
      {recordsFeedback}
      <section aria-label={`${page} categories`} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {visibleWorkflows.map(({ id, label, description }) => {
          const count = id === "units" ? unitRecords.length : pageRecords.filter((record) => record.workflow === id).length;
          const loaded = connectedRecords ? Boolean(currentData) : (!cloudRecords || (savedRecords && !savedRecords.error)) && organisationReady;
          return <button key={id} type="button" onClick={() => { setQuery(""); setActiveWorkflow(id); }}
            className="panel flex min-h-32 flex-col gap-3 p-4 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]">
            <span className="flex items-start justify-between gap-2">
              <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><FileText className="size-[17px]" /></span>
              {loaded && <span aria-hidden className="rounded-full bg-[#eff3ef] px-2 py-0.5 text-xs font-semibold text-[#52635a]">{count}</span>}
            </span>
            <span className="flex w-full items-end justify-between gap-2">
              <span><span className="block text-sm font-semibold text-[#24352c]">{label}</span><span className="mt-1 block text-xs leading-4 text-[#65736b]">{description}</span></span>
              <ChevronRight aria-hidden className="mb-0.5 size-4 shrink-0 text-[var(--brand)]" />
            </span>
          </button>;
        })}
      </section>
      {savedRecords?.error && <p role="status" className="text-sm text-[#65736b]">Couldn’t load saved records.</p>}
    </div>;
  }

  const createAction = (!staffAppointments || linkedStaff) && (!(staff || connectedRecords) || canCreate) && <Button disabled={!canCreate} onClick={() => setCreateOpen(true)}>
    <Plus className="size-4" />{staffCategory ? staffActions[staffCategory.id] ?? "Add record" : activeWorkflow === "hq" ? "Add main branch profile" : activeWorkflow === "units" ? "Add church unit" : page === "People" && activeWorkflow !== "members" ? "Add record" : connectedRecords && page === "Documents" ? "Add record" : copy.action}
  </Button>;

  return <div className="space-y-6">
    {staffCategory && backToStaff}
    {!staff && detail && <button type="button" className={staffBackClass} onClick={() => { setQuery(""); setCreateOpen(false); setActiveWorkflow(""); }}>
      <ArrowLeft aria-hidden className="size-4" />Back to {copy.title}
    </button>}
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]"><span className="h-px w-5 bg-[var(--brand)]" />{workspaceLevelLabel(workspace.level)} workspace</div><h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">{detail?.label ?? copy.title}</h2><p className="mt-1.5 max-w-2xl text-sm text-[#758179]">{detail?.description ?? copy.description}</p></div>
      {staffCategory?.id === "staff" ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/staff/$workflow" params={{ workflow: "ordination" }}>
              <BookOpenCheck aria-hidden className="size-4" />Ordination
            </Link>
          </Button>
          {createAction}
        </div>
      ) : createAction}
    </section>

    {organisation && ["hq", "units", "branch"].includes(activeWorkflow) && <div className="space-y-2">
      {activeWorkflow === "units" && (organisationReady
        ? <StructureDesigner levels={hierarchyLevels} workspace={workspace} canEdit={canEdit} unitRecords={unitRecords} />
        : <p role="status">{remote?.error ?? "Loading church structure…"}</p>)}
      {activeWorkflow !== "units" && <GeneralInformation key={workspace.code} workspace={workspace} />}
      <button type="button" onClick={() => setActivePage("Assets")} className="panel flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:px-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Boxes aria-hidden className="size-4" /></span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-[#24352c]">Manage assets</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-[var(--brand)]" />
      </button>
    </div>}

    {recordsFeedback}
    {connectedRecords && !currentData ? null : <>
    {cloudRecords && (!savedRecords || savedRecords.error) && (
      <p role="status" className="text-sm text-[#65736b]">{savedRecords?.error
        ? staff ? "Couldn’t load saved staff records." : "Couldn’t load saved assets."
        : staff ? "Loading staff records…" : "Loading saved assets…"}</p>
    )}

    {!organisation && <section aria-label={staff ? "Staff summary" : undefined} className="grid gap-3 sm:grid-cols-3">
      <MiniStat label="Records in view" value={String(summaryRecords.length)} note={showStaffRoster ? "Staff roster" : selected?.label ?? page} />
      <MiniStat label="Approved / active" value={String(summaryRecords.filter((record) => ["Approved", "Active"].includes(record.status)).length)} note="Ready for reporting" />
      <MiniStat label="Needs attention" value={String(summaryRecords.filter((record) => ["Draft", "Pending"].includes(record.status)).length)} note="Draft or pending review" warning />
    </section>}

    <section className="panel overflow-hidden print:shadow-none">
      <div className="flex flex-col gap-3 border-b border-[#e9ece9] p-4 sm:flex-row sm:items-center sm:p-5 print:hidden"><div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#99a39c]" /><input aria-label={`Search ${page.toLowerCase()}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={showStaffRoster ? "Search staff by name…" : `Search ${selected?.label.toLowerCase() ?? page.toLowerCase()}...`} className="h-10 w-full rounded-xl border border-[#dfe4e0] bg-[#f9faf9] pl-9 pr-3 text-sm outline-none focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /></div>{!connectedRecords && <Button variant="outline"><Filter className="size-4" />Filter</Button>}<Button variant="outline" onClick={async () => { const { downloadModuleReportPdf } = await import("@/lib/pdf"); downloadModuleReportPdf({ page, workflow: selected?.label ?? page, records, workspace, generatedBy: authSession?.administrator ?? "Workspace administrator" }); }}><FileDown className="size-4" />PDF report</Button><Button variant="outline" onClick={exportRows}><Download className="size-4" />CSV</Button></div>
      {showStaffRoster && <RecordList records={visiblePeople} ariaLabel="Staff roster"
        recordMetadata={(person) => staffSourcePage ? person : currentAppointments.get(person.id)}
        onOpen={staffAppointments ? openPerson : undefined}
        onApprove={staffSourcePage && canCreate ? approveRecord : undefined}
        approvingId={approving}
        onDownload={staffSourcePage ? downloadRecord : undefined}
        emptyTitle={query.trim() ? "No matching people" : cloudRecords && !savedRecords ? "Loading people…" : "No people in the roster yet"}
        emptyDetail={canCreate && !query.trim() && !(cloudRecords && !savedRecords) ? "Add someone in Staff registry or Ordination." : undefined}
      />}
      {(!staff || showStaffCategoryRecords) && <>
        {staff && <h3 className="border-t border-[#eef1ee] px-5 py-3 text-sm font-semibold">{staffAppointments ? connectedRecords ? "Appointment records" : "Unlinked appointments" : `${staffCategory?.label} records`}</h3>}
        <RecordList records={displayedCategoryRecords}
          emptyTitle={connectedRecords ? query.trim() ? "No matching records" : "No records in this workflow yet" : undefined}
          emptyDetail={connectedRecords && canCreate && !query.trim() ? "Add a record to get started." : undefined}
          onApprove={canCreate ? approveRecord : undefined}
          approvingId={approving}
          onDownload={downloadRecord}
        />
      </>}
      <div className="flex items-center justify-between border-t border-[#ecefec] px-5 py-3 text-xs text-[#7f8b84]"><span>{showStaffRoster ? `${visiblePeople.length} ${visiblePeople.length === 1 ? "person" : "people"}` : `${records.length} ${selected?.label.toLowerCase() ?? "records"}`}</span>{!staff && (!connectedRecords || canCreate) && <button disabled={!canCreate} onClick={() => setCreateOpen(true)} className="flex items-center gap-1 font-bold text-[var(--brand)]"><Plus className="size-3" />Add record</button>}</div>
    </section>
    </>}

    {staffAppointments && appointmentPerson && <StaffAppointmentDialog key={appointmentPerson.id} person={appointmentPerson}
      appointments={appointments.filter((record) => appointmentPersonId(record) === appointmentPerson.id)}
      canEdit={canCreate} busy={cloudRecords && !savedRecords} onSave={saveAppointment} onClose={closePerson}
    />}
    {createOpen && canCreate && linkedStaff && <LinkedStaffDialog workflow={staffCategory.id} workspace={workspace.code}
      appointments={pageRecords.filter(({ workflow }) => workflow === "appointments")} onClose={() => setCreateOpen(false)}
      onSave={async (record) => { storeConnectedRecord(await createConnectedRecord(workspace.code, page, record)); setQuery(""); }} />}
    {createOpen && canCreate && !linkedStaff && <RecordDialog key={initialAddWorkflow} open={createOpen} onOpenChange={setCreateOpen} page={page} workspace={workspace.name} workspaceCode={workspace.code} workflows={staff || !detail ? addWorkflows : addWorkflows.filter(({ id }) => id === detail.id)} initialWorkflow={initialAddWorkflow} connectedRecords={connectedRecords} hierarchyLevels={hierarchyLevels} unitRecords={unitRecords} onSave={async (record, assetDraft) => {
      if (connectedRecords) {
        const created = await createConnectedRecord(workspace.code, page, record);
        storeConnectedRecord(created);
        setQuery("");
        return created;
      }
      const created = await addModuleRecord(record, assetDraft);
      if (assets) {
        setActiveWorkflow(created.workflow);
        setQuery("");
      }
      return created;
    }} />}
  </div>;
}

function StructureDesigner({ levels, workspace, canEdit, unitRecords }: {
  levels: HierarchyLevel[];
  workspace: WorkspaceIdentity;
  canEdit: boolean;
  unitRecords: ModuleRecord[];
}) {
  const setHierarchy = useAppStore((state) => state.setHierarchy);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<HierarchyLevel[] | null>(null);
  const [newLevel, setNewLevel] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const editable = draft ?? levels;

  const changeOpen = (next: boolean) => {
    if (saving) return;
    if (!next) {
      setDraft(null);
      setNewLevel("");
    }
    setMessage("");
    setOpen(next);
  };

  const save = async () => {
    const cleaned = editable.map((level) => ({ ...level, name: level.name.trim() }));
    const names = cleaned.map(({ name }) => name.toLowerCase());
    if (names.some((name) => !name) || new Set(names).size !== names.length) {
      setMessage("Give each level a different, non-empty name.");
      return;
    }
    const order = new Map(cleaned.map((level, index) => [level.id, index]));
    if (unitRecords.some((unit) => {
      const parent = unitRecords.find((record) => record.id === unit.fields?.["Parent ID"]);
      const parentIndex = order.get(parent?.fields?.["Level ID"] ?? "");
      const unitIndex = order.get(unit.fields?.["Level ID"] ?? "");
      return parentIndex !== undefined && unitIndex !== undefined && parentIndex >= unitIndex;
    })) {
      setMessage("This order would put a unit above its parent. Keep parent levels before their child levels.");
      return;
    }
    setSaving(true);
    try {
      await saveWorkspaceHierarchy(workspace.code, cleaned);
      setHierarchy(workspace.code, cleaned);
      setDraft(null);
      setNewLevel("");
      setOpen(false);
      toast.success("Church structure saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the structure.");
    } finally {
      setSaving(false);
    }
  };

  const move = (index: number, offset: number) => {
    const reordered = [...editable];
    [reordered[index], reordered[index + offset]] = [reordered[index + offset], reordered[index]];
    setDraft(reordered);
  };

  const path = levels.map((level) => level.name).join(" → ");
  const rowClass = "panel flex w-full items-center gap-3 px-4 py-3 text-left sm:px-5";
  const rowContents = <>
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
      <Network className="size-4" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-[#24352c]">Manage structure</span>
      <span className="block truncate text-xs text-[#65736b]" title={path}>{path}</span>
    </span>
  </>;

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      {canEdit ? (
        <SheetTrigger asChild>
          <button
            type="button"
            className={cn(rowClass, "cursor-pointer transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]")}
          >
            {rowContents}
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[var(--brand)]" />
          </button>
        </SheetTrigger>
      ) : (
        <section aria-label="Manage structure" className={rowClass}>{rowContents}</section>
      )}
      <span className="sr-only" role="status">{!open ? message : ""}</span>
      <SheetContent title="Structure designer" closeDisabled={saving}>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {canEdit && levels.length === 2 && levels[0].id === "headquarters" && levels[1].id === "branch" && !draft && (
            <Button type="button" variant="outline" disabled={saving} onClick={() => {
              const names = ["National", "Directorate", "Field", "Province", "Area", "District", "Assembly"];
              setDraft(names.map((name, index) => ({
                id: index === 0 ? levels[0].id : index === names.length - 1 ? levels[1].id : crypto.randomUUID(),
                name, description: "",
              })));
            }}>Use example church tiers</Button>
          )}
          <ol className="space-y-2">
            {editable.map((level, index) => (
              <li key={level.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[#dfe6e1] p-2">
                <input aria-label={`Level ${index + 1} name`} value={level.name} maxLength={60} disabled={!canEdit || saving}
                  onChange={(event) => setDraft(editable.map((item) => item.id === level.id ? { ...item, name: event.target.value } : item))}
                  className="min-w-28 flex-1 rounded-lg px-2 py-1.5 text-sm font-semibold focus:outline-[var(--brand)]" />
                {canEdit && <>
                  <Button variant="ghost" size="icon" disabled={saving || index <= 1} onClick={() => move(index, -1)} aria-label={`Move ${level.name} up`}><ArrowUp className="size-4" /></Button>
                  <Button variant="ghost" size="icon" disabled={saving || index === 0 || index === editable.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${level.name} down`}><ArrowDown className="size-4" /></Button>
                  <Button variant="ghost" size="icon" disabled={saving || index === 0 || editable.length <= 2 || unitRecords.some((record) => record.fields?.["Level ID"] === level.id)} onClick={() => setDraft(editable.filter((item) => item.id !== level.id))} aria-label={`Remove ${level.name}`}><Trash2 className="size-4" /></Button>
                </>}
              </li>
            ))}
          </ol>
          {canEdit && <>
            <form className="flex flex-wrap gap-2" onSubmit={(event) => {
              event.preventDefault();
              if (!newLevel.trim()) return;
              setDraft([...editable, { id: crypto.randomUUID(), name: newLevel.trim(), description: "" }]);
              setNewLevel("");
            }}>
              <input aria-label="New hierarchy level" value={newLevel} maxLength={60} onChange={(event) => setNewLevel(event.target.value)} placeholder="e.g. Diocese or Parish" className="h-10 min-w-32 flex-1 rounded-xl border border-[#dbe2dd] px-3 text-sm" />
              <Button type="submit" variant="outline" disabled={saving || !newLevel.trim()}><Plus className="size-4" />Add level</Button>
            </form>
          </>}
          {message && <p role="alert" className="text-sm text-[#9b3f31]">{message}</p>}
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-[#e3e9e5] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <SheetClose asChild><Button variant="outline" disabled={saving}>Cancel</Button></SheetClose>
          <Button onClick={save} disabled={!draft || saving || !canEdit}>{saving ? "Saving…" : "Save structure"}</Button>
        </footer>
      </SheetContent>
    </Sheet>
  );
}

function RecordList({ records, onApprove, onDownload, onOpen, recordMetadata = (record) => record, ariaLabel = "Records", emptyTitle, emptyDetail, approvingId }: {
  records: ModuleRecord[];
  onApprove?: (id: string) => void;
  approvingId?: string | null;
  onDownload?: (record: ModuleRecord) => void;
  onOpen?: (record: ModuleRecord, trigger: HTMLButtonElement | null) => void;
  recordMetadata?: (record: ModuleRecord) => Pick<ModuleRecord, "status" | "date"> | undefined;
  ariaLabel?: string;
  emptyTitle?: string;
  emptyDetail?: string;
}) {
  if (!records.length) return (
    <div className="px-5 py-16 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><Search aria-hidden className="size-5" /></span>
      <strong className="mt-4 block text-sm text-[#2d3a34]">{emptyTitle ?? "No records in this workflow yet"}</strong>
      {(emptyDetail || !emptyTitle) && <span className="mt-1 block text-xs text-[#65736b]">{emptyDetail ?? "Create the first record or choose another workflow."}</span>}
    </div>
  );

  const hasActions = Boolean(onOpen || onDownload || onApprove);
  const rowClick = (record: ModuleRecord) => onOpen ? (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("button, a")) return;
    onOpen(record, event.currentTarget.querySelector<HTMLButtonElement>("[data-open-record]"));
  } : undefined;

  const title = (record: ModuleRecord) => onOpen ? (
    <button type="button" data-open-record aria-haspopup="dialog" aria-label={`Appointments for ${record.title}, ${record.reference}`}
      onClick={(event) => onOpen(record, event.currentTarget)}
      className="block break-words rounded-sm text-left text-sm font-bold text-[#26352d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]">
      {record.title}
    </button>
  ) : <strong className="block truncate text-sm text-[#26352d]">{record.title}</strong>;

  const memberLink = (record: ModuleRecord) => record.memberId && record.workspaceCode && <Link
    to="/people/$workspace/members/$member" params={{ workspace: record.workspaceCode, member: record.memberId }}
    className="block text-xs font-semibold text-[var(--brand)] hover:underline">{record.fields?.Member || "Member profile"}</Link>;

  const actions = (record: ModuleRecord) => <div className="flex items-center justify-end gap-1">
    <AssetPhotoButton record={record} />
    {onDownload && <button type="button" onClick={() => onDownload(record)} aria-label={`Download ${record.reference} PDF`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"><FileDown aria-hidden className="size-3.5" />PDF</button>}
    {onApprove && ["Draft", "Pending"].includes(record.status) && <button type="button" onClick={() => onApprove(record.id)} disabled={Boolean(approvingId)} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"><Check aria-hidden className="size-3.5" />{approvingId === record.id ? "Approving…" : "Approve"}</button>}
    {onOpen && <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--brand)]" />}
  </div>;

  return <>
    <ul aria-label={ariaLabel} className="grid gap-3 p-4 md:hidden">
      {records.map((record) => { const metadata = recordMetadata(record); return <li key={record.id} onClick={rowClick(record)} className={cn("rounded-2xl border border-[#e3e8e4] p-4", onOpen && "cursor-pointer hover:bg-[#f8faf8]")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] text-[#65736b]">{record.reference}</div>
            <div className="mt-1">{title(record)}</div>
            {memberLink(record)}
            {record.detail && <p className="mt-0.5 truncate text-xs text-[#65736b]">{record.detail}</p>}
          </div>
          {metadata && <StatusBadge status={metadata.status} />}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#edf0ed] pt-3 text-xs text-[#65736b]">
          <span>{record.unit}{metadata && ` · ${formatDate(metadata.date)}`}</span>
          {hasActions && actions(record)}
        </div>
      </li>; })}
    </ul>
    <div className="hidden overflow-x-auto md:block">
      <table aria-label={ariaLabel} className="w-full min-w-[840px] text-left">
        <thead><tr className="border-b border-[#ecefec] bg-[#fafbfa] text-[10px] font-bold uppercase tracking-[0.1em] text-[#8b9690]">
          <th scope="col" className="px-5 py-3.5">Record</th>
          <th scope="col" className="px-5 py-3.5">Reference</th>
          <th scope="col" className="px-5 py-3.5">Unit</th>
          <th scope="col" className="px-5 py-3.5">Date</th><th scope="col" className="px-5 py-3.5">Status</th>
          {hasActions && <th scope="col" className="px-5 py-3.5 print:hidden"><span className="sr-only">Actions</span></th>}
        </tr></thead>
        <tbody className="divide-y divide-[#eef1ee]">
          {records.map((record) => { const metadata = recordMetadata(record); return <tr key={record.id} onClick={rowClick(record)} className={cn("group hover:bg-[#f8faf8]", onOpen && "cursor-pointer")}>
            <td className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">{record.attachment?.endsWith(".mp3") ? <FileAudio aria-hidden className="size-4" /> : <FileText aria-hidden className="size-4" />}</span>
                <div className="min-w-0">{title(record)}{memberLink(record)}{record.detail && <span className="mt-0.5 block max-w-[340px] truncate text-xs text-[#65736b]">{record.detail}</span>}</div>
              </div>
            </td>
            <td className="px-5 py-4 font-mono text-xs text-[#65736b]">{record.reference}</td>
            <td className="px-5 py-4 text-sm text-[#56645c]">{record.unit}</td>
            <td className="px-5 py-4 text-sm text-[#56645c]">{metadata ? formatDate(metadata.date) : "—"}</td><td className="px-5 py-4">{metadata ? <StatusBadge status={metadata.status} /> : "—"}</td>
            {hasActions && <td className="px-5 py-4 print:hidden">{actions(record)}</td>}
          </tr>; })}
        </tbody>
      </table>
    </div>
  </>;
}

function RecordDialog({ open, onOpenChange, page, workspace, workspaceCode, workflows, initialWorkflow, hierarchyLevels, unitRecords, connectedRecords = false, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; page: string; workspace: string; workspaceCode: string; workflows: WorkflowDefinition[]; initialWorkflow: string; hierarchyLevels: HierarchyLevel[]; unitRecords: ModuleRecord[]; connectedRecords?: boolean; onSave: (record: Omit<ModuleRecord, "id" | "reference" | "createdAt">, assetDraft?: { id: string; workspaceCode: string }) => Promise<ModuleRecord> }) {
  const [title, setTitle] = useState("");
  const [workflow, setWorkflow] = useState(initialWorkflow);
  const [status, setStatus] = useState<RecordStatus>("Draft");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [detail, setDetail] = useState("");
  const [commissioner, setCommissioner] = useState("");
  const [hqAddress, setHqAddress] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [unitLevel, setUnitLevel] = useState(hierarchyLevels[1]?.id ?? "");
  const [parentUnit, setParentUnit] = useState(workspaceCode);
  const [leader, setLeader] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const assetId = useRef<string | null>(null);
  const stagedPhoto = useRef<{ photo: Blob; path: string } | null>(null);
  const isAsset = page === "Assets";
  const isStaffRecord = page === "Staff & roles";
  const staffAction = isStaffRecord ? staffActions[initialWorkflow] : undefined;
  const showStatusField = !isStaffRecord;
  const [saving, setSaving] = useState(false);
  const isHeadquarters = page === "Organisation" && workflow === "hq";
  const isUnit = page === "Organisation" && workflow === "units";
  const levelIndex = hierarchyLevels.findIndex((level) => level.id === unitLevel);
  const unitLevelName = hierarchyLevels[levelIndex]?.name;
  const validParentLevels = new Set(hierarchyLevels.slice(1, Math.max(1, levelIndex)).map((level) => level.id));
  const parentOptions = [{ value: workspaceCode, label: workspace }, ...unitRecords
    .filter((record) => validParentLevels.has(record.fields?.["Level ID"] ?? ""))
    .map((record) => ({ value: record.id, label: record.title }))];
  const parentName = parentOptions.find((option) => option.value === parentUnit)?.label;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || preparingPhoto || (isAsset && !workflows.some((item) => item.id === workflow)) || (isUnit && (!title.trim() || !unitLevelName || !parentName))) return;
    const hqFields = isHeadquarters ? {
      Name: title,
      "Date of Creation": date,
      "Name of Commissioner": commissioner,
      "HQ Address": hqAddress,
      State: stateName,
      "Portal Code": postalCode,
    } : undefined;
    const unitFields = isUnit ? {
      "Unit name": title,
      "Structure level": unitLevelName ?? "",
      "Level ID": unitLevel,
      "Parent ID": parentUnit,
      "Reports to": parentName ?? "—",
      Leader: leader || "—",
    } : undefined;
    const resolvedDetail = isHeadquarters
      ? `Commissioner: ${commissioner} · ${hqAddress}, ${stateName} · ${postalCode}`
      : isUnit
        ? `${unitLevelName} · Reports to ${parentName}${leader ? ` · Lead: ${leader}` : ""}`
        : isStaffRecord ? detail.trim() : detail;
    setSaving(true);
    try {
      let assetDraft: { id: string; workspaceCode: string } | undefined;
      let attachment = file?.name;
      if (isAsset && !connectedRecords) {
        assetId.current ??= crypto.randomUUID();
        assetDraft = { id: assetId.current, workspaceCode };
        if (photo) {
          if (stagedPhoto.current?.photo !== photo) {
            const local = !isSupabaseConfigured || workspaceCode.startsWith("preview-");
            stagedPhoto.current = { photo, path: await storeAssetPhoto(photo, workspaceCode, assetDraft.id, local) };
          }
          attachment = stagedPhoto.current?.path;
        }
      }
      const created = await onSave({
        page, workflow, title: title.trim(), unit: workspace,
        status: isHeadquarters || isUnit ? "Active" : showStatusField ? status : "Draft",
        date, detail: resolvedDetail,
        fields: hqFields ?? unitFields ?? (isAsset ? { "Asset type": workflows.find((item) => item.id === workflow)?.label ?? "" } : undefined),
        attachment,
      }, assetDraft);
      if (!connectedRecords && !isAsset && file) void uploadRecordAttachment(file, workspaceCode, created.id);
      toast.success(isHeadquarters ? "Main branch created." : isUnit ? "Church unit created." : isAsset ? "Asset saved." : "Record saved.");
      onOpenChange(false);
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not save this record.");
    } finally {
      setSaving(false);
    }
  };

  if (isHeadquarters) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader title="Create main branch" description="Add the main branch’s official details." /><form onSubmit={submit} className="space-y-6"><FormSection number="1" title="General information"><FormField label="Name" value={title} onChange={setTitle} placeholder="e.g. Central Main Branch" required /><div className="grid gap-4 sm:grid-cols-2"><FormField label="Date of Creation" type="date" value={date} onChange={setDate} required /><FormField label="Name of Commissioner" value={commissioner} onChange={setCommissioner} placeholder="Optional" /></div></FormSection><FormSection number="2" title="Location information"><FormField label="Main branch address" value={hqAddress} onChange={setHqAddress} placeholder="Street and town (optional)" /><div className="grid gap-4 sm:grid-cols-2"><FormField label="State" value={stateName} onChange={setStateName} placeholder="State or region (optional)" /><FormField label="Portal Code" value={postalCode} onChange={setPostalCode} placeholder="Optional" /></div></FormSection><div className="rounded-xl bg-[var(--brand-soft)] px-4 py-3 text-xs leading-5 text-[var(--brand)]">This creates an active main branch profile in <strong>{workspace}</strong>. It remains searchable, auditable and available in branded PDF reports.</div><div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => onOpenChange(false)}><X className="size-4" />Cancel</Button><Button type="submit" disabled={saving}><Check className="size-4" />Create main branch</Button></div></form></DialogContent></Dialog>;
  }

  if (isUnit) {
    return <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader title="Add church unit" description="Choose its level and the unit it reports to." />
        <form onSubmit={submit} className="space-y-4">
          <FormField label="Unit name" value={title} onChange={setTitle} placeholder="e.g. Grace Community" required />
          <SelectField label="Structure level" value={unitLevel} onChange={(value) => { setUnitLevel(value); setParentUnit(workspaceCode); }} options={hierarchyLevels.slice(1).map((level) => ({ value: level.id, label: level.name }))} />
          <SelectField label="Reports to" value={parentUnit} onChange={setParentUnit} options={parentOptions} />
          <FormField label="Leader (optional)" value={leader} onChange={setLeader} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}><Check className="size-4" />{saving ? "Saving…" : "Add church unit"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>;
  }

  return <Dialog open={open} onOpenChange={(next) => { if (!saving && !preparingPhoto) onOpenChange(next); }}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader title={staffAction ?? (isAsset ? "Add asset" : `New ${page.toLowerCase()} record`)} description={connectedRecords ? page === "People" ? "Save a record in this church’s membership register. This doesn’t create a login or send an invitation." : "Save a record in this church workspace." : staffAction ? "Add the details for this record." : isAsset ? "Add a photo if you have one." : "Create the record now. When Supabase is configured, data and attachments sync securely to the church workspace."} /><form onSubmit={submit} className="space-y-4"><FormField label="Name or title" value={title} onChange={setTitle} placeholder="Enter the record title" maxLength={connectedRecords ? 140 : undefined} required />{(!staffAction || showStatusField) && <div className="grid gap-4 sm:grid-cols-2">{!staffAction && <SelectField label={isAsset ? "Asset type" : "Workflow"} value={workflow} onChange={setWorkflow} options={workflows.map((item) => ({ value: item.id, label: item.label }))} />}{showStatusField && <SelectField label="Status" value={status} onChange={(value) => setStatus(value as RecordStatus)} options={statuses.map((item) => ({ value: item, label: item }))} />}</div>}<div className="grid gap-4 sm:grid-cols-2"><FormField label="Date" type="date" value={date} onChange={setDate} required /><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#526059]">Church unit</span><input value={workspace} disabled className="h-11 w-full rounded-xl border border-[#d9e0db] bg-[#f1f4f1] px-3.5 text-sm text-[#7e8983]" /></label></div><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#526059]">{isStaffRecord || connectedRecords ? "Details (optional)" : "Details"}</span><textarea value={detail} onChange={(event) => setDetail(event.target.value)} required={!isStaffRecord && !connectedRecords} maxLength={connectedRecords ? 700 : undefined} rows={4} placeholder={isStaffRecord ? "Add any extra notes" : "Add details needed for review and reporting"} className="w-full resize-none rounded-xl border border-[#d9e0db] bg-[#fafbfa] px-3.5 py-3 text-sm outline-none focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand)]/10" /></label>{!connectedRecords && isAsset ? <AssetPhotoField photo={photo} onPhoto={setPhoto} onPreparing={setPreparingPhoto} disabled={saving || preparingPhoto} /> : !connectedRecords && <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#cbd5ce] bg-[#f8faf8] p-4 hover:border-[var(--brand)]"><span className="grid size-10 place-items-center rounded-xl bg-white text-[var(--brand)] shadow-sm"><Paperclip className="size-[18px]" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-[#526059]">Attach document, image or audio</span><span className="mt-0.5 block truncate text-[11px] text-[#8a958f]">{file?.name || "Ready for secure cloud storage"}</span></span><input type="file" className="sr-only" accept="image/*,audio/*,.pdf,.doc,.docx" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>}<div className="flex justify-end gap-2 pt-2"><Button type="button" variant="ghost" disabled={saving || preparingPhoto} onClick={() => onOpenChange(false)}><X className="size-4" />Cancel</Button><Button type="submit" disabled={saving || preparingPhoto}><Check className="size-4" />{saving ? "Saving…" : isAsset ? "Save asset" : "Save record"}</Button></div></form></DialogContent></Dialog>;
}

function AuditPage({ query, setQuery, entries, workspace, generatedBy }: { query: string; setQuery: (query: string) => void; entries: AuditEntry[]; workspace: WorkspaceIdentity; generatedBy: string }) {
  const filtered = entries.filter((entry) => `${entry.action} ${entry.actor} ${entry.page} ${entry.detail}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="space-y-6"><section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]"><ShieldCheck className="size-3.5" />Security & accountability</div><h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">Activity audit</h2><p className="mt-1.5 text-sm text-[#758179]">A persistent record of important changes, approvals and new entries.</p></div><Button onClick={async () => { const { downloadAuditReportPdf } = await import("@/lib/pdf"); downloadAuditReportPdf({ entries: filtered, workspace, generatedBy }); }}><FileDown className="size-4" />Download audit PDF</Button></section><section className="panel overflow-hidden"><div className="border-b border-[#e9ece9] p-4 sm:p-5"><div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#99a39c]" /><input aria-label="Search audit history" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activity..." className="h-10 w-full rounded-xl border border-[#dfe4e0] bg-[#f9faf9] pl-9 pr-3 text-sm outline-none focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand)]/10" /></div></div><div className="divide-y divide-[#edf0ed]">{filtered.length === 0 && <p className="p-5 text-sm text-[#65736b]">{query.trim() ? "No matching activity." : "No activity recorded yet."}</p>}{filtered.map((entry) => <div key={entry.id} className="flex gap-4 p-4 sm:p-5"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><History className="size-[18px]" /></span><div className="min-w-0 flex-1"><div className="flex flex-col justify-between gap-1 sm:flex-row"><strong className="text-sm text-[#26352d]">{entry.action}</strong><time className="text-[10px] text-[#8a958f]">{new Date(entry.occurredAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</time></div><p className="mt-1 text-xs text-[#728078]">{entry.detail}</p><div className="mt-2 flex gap-2 text-[10px] font-semibold text-[#929b95]"><span>{entry.actor}</span><span>·</span><span>{entry.page}</span></div></div></div>)}</div></section></div>;
}

function FormSection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return <fieldset className="rounded-2xl border border-[#dfe6e1] bg-[#fbfcfb] p-4 sm:p-5"><legend className="px-1"><span className="inline-flex items-center gap-2 text-sm font-bold text-[#25372e]"><span className="grid size-7 place-items-center rounded-lg bg-[var(--brand)] text-[11px] text-white">{number}</span>{title}</span></legend><div className="mt-2 grid gap-4">{children}</div></fieldset>;
}

function FormField({ label, value, onChange, type = "text", placeholder, required, maxLength }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean; maxLength?: number }) { return <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#526059]">{label}{required && <span className="text-[#bd5b4b]"> *</span>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} maxLength={maxLength} className="h-11 w-full rounded-xl border border-[#d9e0db] bg-[#fafbfa] px-3.5 text-sm outline-none focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand)]/10" /></label>; }
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }> }) {
  return <PillSelect label={label} value={value} onValueChange={onChange} options={options} labelClassName="text-xs font-bold text-[#526059]" />;
}
function StatusBadge({ status }: { status: RecordStatus }) { const positive = ["Active", "Approved"].includes(status); const warning = ["Draft", "Pending", "On leave"].includes(status); return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold", positive ? "bg-[#e5f1eb] text-[#277058]" : warning ? "bg-[#f5ecd8] text-[#926b24]" : "bg-[#edf0ee] text-[#657169]")}><span className="size-1.5 rounded-full bg-current" />{status}</span>; }
function MiniStat({ label, value, note, warning }: { label: string; value: string; note: string; warning?: boolean }) { return <div className="panel flex items-center gap-4 p-4"><span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", warning ? "bg-[#f5e9dd] text-[#ac6845]" : "bg-[var(--brand-soft)] text-[var(--brand)]")}><UsersRound className="size-5" /></span><span className="min-w-0"><span className="block text-[11px] font-semibold text-[#87928b]">{label}</span><strong className="font-display text-xl text-[#213229]">{value}</strong><span className="ml-2 text-[9px] text-[#9ba49e]">{note}</span></span></div>; }
function formatDate(value: string) { return new Date(`${value}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }); }
