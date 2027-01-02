import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Download, FileDown, FileText, IdCard, Plus, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { WorkspaceIdentity } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { approveConnectedPerson, createConnectedPerson, readConnectedPeople, readMemberDirectory, readMemberProfile, updateConnectedPerson, type PeopleInput } from "@/lib/connected-people";
import { moduleWorkflows, type ModuleRecord } from "@/lib/workflows";
import { useAppStore } from "@/store/app-store";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { MembershipDocumentPreview, membershipDocumentKind } from "./membership-document";
import { memberRegisters, PeopleRecordDialog, type PeopleDraft } from "./people-record-dialog";

const definitions = moduleWorkflows.People;
const issued = new Set(["Active", "Approved"]);
const isDocument = (record: ModuleRecord) => ["cards", "permits", "marriage"].includes(record.workflow);
const isDepartment = (record: ModuleRecord) => record.workflow === "departments" && !record.memberId;
const cardRecord = (record: ModuleRecord) => issued.has(record.status) &&
  (record.workflow === "cards" || (record.workflow === "permits" && record.fields?.["Permit type"] === "ISV"));
const workflowRecords = (records: ModuleRecord[], workflow: string) => workflow === "cards"
  ? records.filter(cardRecord) : records.filter((record) => record.workflow === workflow);
const heading = "font-display text-2xl font-semibold tracking-tight text-[#17271f]";
const backClass = "inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand)] hover:underline";

type MembershipView = { records: ModuleRecord[]; workflows: string[]; member?: ModuleRecord; truncated?: boolean };

export function ConnectedMembership({ workspace, memberId }: { workspace: WorkspaceIdentity; memberId?: string }) {
  const [data, setData] = useState<MembershipView>();
  const [directory, setDirectory] = useState<Pick<ModuleRecord, "id" | "title">[]>([]);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [workflow, setWorkflow] = useState("");
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState<"cards" | "list">("cards");
  const [draft, setDraft] = useState<PeopleDraft>();
  const [previewRecord, setDocument] = useState<ModuleRecord>();
  const [approving, setApproving] = useState("");
  const canEdit = ["owner", "admin"].includes(workspace.role);
  const setActivePage = useAppStore((state) => state.setActivePage);
  useEffect(() => {
    let active = true;
    const view = memberId ? readMemberProfile(workspace.code, memberId) : readConnectedPeople(workspace.code);
    void Promise.all([view, memberId ? Promise.resolve([]) : readMemberDirectory(workspace.code)]).then(
      ([result, people]) => {
        if (!active) return;
        setData({ ...result, workflows: result.workflows ?? definitions.map(({ id }) => id) });
        setDirectory(people);
        setError("");
      },
      (failure: Error) => { if (active) setError(failure.message || "Couldn’t load membership records."); },
    );
    return () => { active = false; };
  }, [workspace.code, memberId, reload]);

  async function save(input: PeopleInput) {
    const record = draft?.existing ? await updateConnectedPerson(workspace.code, draft.existing.id, input)
      : await createConnectedPerson(workspace.code, input);
    setReload((value) => value + 1);
    if (isDocument(record)) setDocument(record);
  }

  async function approve(record: ModuleRecord) {
    setApproving(record.id);
    try {
      const updated = await approveConnectedPerson(workspace.code, record.id);
      setData((value) => value && { ...value, records: value.records.map((item) => item.id === updated.id ? updated : item) });
      toast.success("Record approved.");
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Couldn’t approve the record.");
    } finally {
      setApproving("");
    }
  }

  const profileBack = <Link to="/dashboard" onClick={() => setActivePage("People")} className={backClass}>
    <ArrowLeft className="size-4" />Back to Membership
  </Link>;
  if (!data) return <div className="space-y-4">
    {memberId && profileBack}
    {error ? <div role="alert" className="panel flex flex-wrap items-center gap-3 p-4 text-sm">
      <span>{error}</span><Button variant="outline" onClick={() => { setError(""); setReload((value) => value + 1); }}>Try again</Button>
    </div> : <p role="status" className="text-sm text-[#65736b]">Loading membership records…</p>}
  </div>;

  const { records, member } = data;
  const departments = records.filter(isDepartment);
  const members = member ? [member] : directory;
  const byMember = new Map(members.map(({ id, title }) => [id, title]));
  const byDepartment = new Map(departments.map(({ id, title }) => [id, title]));
  const canIssueCards = data.workflows.includes("cards");
  const categories = definitions.filter(({ id }) => data.workflows.includes(id)).map((category) => {
    if (canIssueCards) return category;
    if (category.id === "baptism") return { ...category, description: "Baptism records" };
    if (category.id === "tithers") return { ...category, description: "Tither register" };
    return category;
  });
  const selected = categories.find(({ id }) => id === workflow);
  const visible = selected ? workflowRecords(records, selected.id).filter((record) =>
    (selected.id !== "departments" || isDepartment(record)) &&
    [record.title, record.reference, record.detail, byMember.get(record.memberId ?? "") ?? ""]
      .some((text) => text.toLowerCase().includes(search.trim().toLowerCase())),
  ) : [];
  const personRecords = member ? records.filter((record) => record.memberId === member.id) : [];
  const openDraft = (value: PeopleDraft) => setDraft(value);
  const memberLink = (id: string, title: string) => <Link to="/people/$workspace/members/$member"
    params={{ workspace: workspace.code, member: id }} className="font-semibold text-[var(--brand)] hover:underline">{title}</Link>;

  async function downloadReport() {
    const { downloadModuleReportPdf } = await import("@/lib/pdf");
    downloadModuleReportPdf({ page: "People", workflow: selected?.label ?? "Membership", records: visible, workspace, generatedBy: workspace.administrator });
  }

  function exportCsv() {
    const rows = [["Reference", "Name", "Status", "Date", "Notes", "Details"], ...visible.map((record) => [
      record.reference, record.title, record.status, record.date, record.detail,
      Object.entries(record.fields ?? {}).map(([key, value]) => key + ": " + value).join(" · "),
    ])];
    const quote = (cell: string) => '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(cell) ? "'" : "") + cell.replaceAll('"', '""') + '"';
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.map(quote).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `membership-${selected?.id ?? "records"}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const recordList = (items: ModuleRecord[], showIssue = false) => items.length ? <ul className="divide-y divide-[#e9eeeb]">
    {items.map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 text-sm">
        {record.workflow === "members" ? memberLink(record.id, record.title) : <>
          <p className="break-words font-semibold">{record.memberId ? byMember.get(record.memberId) ?? record.title : record.title}</p>
          {record.departmentId && <p className="text-[#65736b]">{byDepartment.get(record.departmentId) ?? "Department assignment"}</p>}
          {isDocument(record) && <p className="text-xs text-[#65736b]">{membershipDocumentKind(record)}</p>}
        </>}
        <p className="text-xs text-[#65736b]">{record.reference} · {record.date} · {record.status}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {record.memberId && !memberId && memberLink(record.memberId, "Member profile")}
        {isDocument(record) && <Button variant="outline" onClick={() => setDocument(record)}>View document</Button>}
        {canEdit && record.workflow === "marriage" && <Button variant="outline" onClick={() => openDraft({ workflow: "marriage", existing: record })}>Edit</Button>}
        {canEdit && ["Draft", "Pending"].includes(record.status) && <Button variant="outline" disabled={Boolean(approving)} onClick={() => void approve(record)}>
          {approving === record.id ? "Approving…" : "Approve"}</Button>}
        {canEdit && canIssueCards && showIssue && record.memberId && record.status !== "Closed" && <Button variant="outline"
          onClick={() => openDraft({ workflow: "cards", memberId: record.memberId, cardType: record.workflow })}><IdCard className="size-4" />Issue card</Button>}
      </div>
    </li>)}
  </ul> : <p className="px-4 py-6 text-sm text-[#65736b]">{search ? "No matching records." : "No records yet."}</p>;

  return <div className="space-y-6">
    {error && <p role="alert" className="panel p-4 text-sm text-red-700">{error}</p>}
    {member ? <>
      {profileBack}
      <header className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><UsersRound className="size-5" /></span>
          <div className="min-w-0 flex-1"><h2 className={heading}>{member.title}</h2><p className="text-sm text-[#65736b]">{member.reference} · {member.status}</p></div>
          {canEdit && <Button variant="outline" onClick={() => openDraft({ workflow: "members", existing: member })}>Edit member details</Button>}
        </div>
        <dl className="grid gap-4 border-t border-[#e9eeeb] pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries({ "Date joined": member.date, ...member.fields }).map(([label, value]) => <div key={label}>
            <dt className="text-xs font-semibold text-[#65736b]">{label}</dt><dd className="mt-1 break-words text-sm">{value}</dd>
          </div>)}
        </dl>
        {member.detail && <p className="whitespace-pre-wrap text-sm text-[#65736b]">{member.detail}</p>}
      </header>
      <section className="grid gap-4 md:grid-cols-2">
        {categories.filter(({ id }) => id !== "members").map(({ id, label }) => {
          const items = workflowRecords(personRecords, id);
          const register = memberRegisters.some(({ value }) => value === id);
          const cardOptions = memberRegisters.filter(({ value }) => personRecords.some((record) => record.workflow === value && record.status !== "Closed"));
          return <section key={id} className="panel min-w-0 overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9eeeb] p-4">
              <h3 className="flex items-center gap-2 font-semibold">{id === "cards" && <IdCard className="size-4 text-[var(--brand)]" />}{label}</h3>
              {canEdit && (!register || !items.length) && (id !== "cards" || cardOptions.length > 0) && <Button variant="outline"
                onClick={() => openDraft({ workflow: id, memberId: member.id })}>
                <Plus className="size-4" />{id === "departments" ? "Assign department" : id === "cards" ? "Issue card" : "Add record"}</Button>}
            </header>
            {recordList(items, register)}
          </section>;
        })}
      </section>
    </> : <>
      {selected && <button type="button" className={backClass} onClick={() => { setWorkflow(""); setSearch(""); }}>
        <ArrowLeft className="size-4" />Back to Membership
      </button>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <header><p className="mb-1 text-xs font-semibold text-[var(--brand)]">{workspaceLevelLabel(workspace.level)} workspace</p>
          <h2 className={heading}>{selected?.label ?? "Membership"}</h2>
          <p className="mt-1 text-sm text-[#65736b]">{selected?.description ?? "Manage your member register and church records."}</p>
        </header>
        {canEdit && selected && <Button onClick={() => openDraft({ workflow: selected.id })}><Plus className="size-4" />
          {({ members: "Register member", departments: "Create department", cards: "Issue card", permits: "Issue transfer permit" } as Record<string, string>)[selected.id] ?? "Add record"}
        </Button>}
      </div>
      {!selected ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {categories.map(({ id, label, description }) => <button key={id} type="button" onClick={() => setWorkflow(id)}
          className="panel space-y-3 p-4 text-left hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-[var(--brand)]">
          <span className="flex items-center justify-between"><FileText className="size-5 text-[var(--brand)]" />
            <span className="text-xs font-semibold text-[#65736b]">{workflowRecords(records, id).filter((record) => id !== "departments" || isDepartment(record)).length}</span></span>
          <span className="flex items-center justify-between gap-2">
            <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-[#65736b]">{description}</span></span>
            <ChevronRight className="size-4 shrink-0 text-[var(--brand)]" />
          </span>
        </button>)}
      </div> : <>
        {data.truncated && <p role="status" className="text-sm text-[#65736b]">Showing the latest 1,000 records.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" aria-label={`Search ${selected.label}`} placeholder={`Search ${selected.label.toLowerCase()}`} value={search}
            onChange={(event) => setSearch(event.target.value)} className="min-h-10 min-w-0 max-w-sm flex-1 rounded-xl border border-[#dfe4e0] bg-white px-3 text-sm" />
          <Button variant="outline" onClick={() => void downloadReport()}><FileDown className="size-4" />PDF report</Button>
          <Button variant="outline" onClick={exportCsv}><Download className="size-4" />CSV</Button>
          {selected.id === "departments" && <>
            <Button variant={layout === "cards" ? "default" : "outline"} aria-pressed={layout === "cards"} onClick={() => setLayout("cards")}>Cards view</Button>
            <Button variant={layout === "list" ? "default" : "outline"} aria-pressed={layout === "list"} onClick={() => setLayout("list")}>List view</Button>
          </>}
        </div>
        {selected.id === "departments" && visible.length ? <div className={layout === "cards" ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
          {visible.map((department) => {
            const assigned = records.filter(({ departmentId }) => departmentId === department.id);
            return <section key={department.id} className="panel space-y-3 p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div><h3 className="font-semibold">{department.title}</h3><p className="text-sm text-[#65736b]">{assigned.length} members</p></div>
                {canEdit && <Button variant="outline" onClick={() => openDraft({ workflow: "departments", departmentId: department.id })}>Assign member</Button>}
              </div>
              {department.detail && <p className="text-sm text-[#65736b]">{department.detail}</p>}
              {assigned.length > 0 && <ul className="space-y-1 text-sm">{assigned.map((record) => <li key={record.id}>
                {record.memberId ? memberLink(record.memberId, byMember.get(record.memberId) ?? record.title) : record.title}
              </li>)}</ul>}
            </section>;
          })}
        </div> : <section className="panel overflow-hidden">{recordList(visible, memberRegisters.some(({ value }) => value === selected.id))}</section>}
      </>}
    </>}
    {draft && <PeopleRecordDialog key={`${draft.workflow}:${draft.memberId ?? ""}:${draft.departmentId ?? ""}:${draft.cardType ?? ""}`}
      draft={draft} church={workspace.name} members={members} departments={departments} records={records} cardsEnabled={canIssueCards}
      onSave={save} onClose={() => setDraft(undefined)} />}
    {previewRecord && !draft && <Dialog open onOpenChange={(open) => { if (!open) setDocument(undefined); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader title={membershipDocumentKind(previewRecord)} description={previewRecord.reference} />
        <MembershipDocumentPreview record={previewRecord} church={workspace.name} downloadable={issued.has(previewRecord.status)} />
      </DialogContent>
    </Dialog>}
  </div>;
}
