import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Banknote, BookOpen, CalendarDays, ClipboardList, Plus, ReceiptText } from "lucide-react";
import { navigationFor } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { isSupabaseConfigured, loadWorkspaceRecords } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { workflowsFor, type ModuleRecord } from "@/lib/workflows";
import { useAppStore } from "@/store/app-store";
import { readBranchSettings } from "@/lib/branch-settings";

const dateFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const localDateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "Africa/Lagos" });
const recordPages = ["Finance", "Events", "Record book", "Assets", "Staff & roles"];

const quickLinks = [
  { label: "Account book", detail: "Income and expenses", icon: Banknote, page: "Finance" },
  { label: "Minutes", detail: "Meeting notes", icon: BookOpen, page: "Meetings" },
  { label: "Register", detail: "Service attendance", icon: ClipboardList, page: "Attendance" },
  { label: "Events", detail: "Calendar and programmes", icon: CalendarDays, page: "Events" },
];

const actionClass = "inline-flex items-center gap-1 text-left text-xs font-semibold text-[var(--brand)] hover:underline";

export function OverviewCards({ onCreate }: { onCreate?: () => void }) {
  const { workspace, authSession, moduleRecords, setActivePage } = useAppStore();
  const [remote, setRemote] = useState<{ records: ModuleRecord[]; failed?: boolean }>();
  const [connectedPayroll, setConnectedPayroll] = useState<boolean>();
  const allowedPages = new Set(navigationFor(workspace).flatMap(({ items }) => items.map(({ label }) => label)));
  const live = isSupabaseConfigured && !workspace.code.startsWith("preview-");
  const individual = workspace.scope === "individual";
  const connected = authSession?.provider === "connected";
  const readPayrollSetting = connected && allowedPages.has("Staff & roles");

  useEffect(() => {
    if (!readPayrollSetting) return;
    let current = true;
    void readBranchSettings(workspace.code).then(
      ({ features }) => { if (current) setConnectedPayroll(features.payroll); },
      () => { if (current) setConnectedPayroll(false); },
    );
    return () => { current = false; };
  }, [readPayrollSetting, workspace.code]);

  useEffect(() => {
    if (!live) return;
    let current = true;
    const visiblePages = new Set(navigationFor(workspace).flatMap(({ items }) => items.map(({ label }) => label)));
    const modules = recordPages.filter((page) => visiblePages.has(page));
    void loadWorkspaceRecords(workspace.code, modules).then(
      (records) => { if (current) setRemote({ records }); },
      () => { if (current) setRemote({ records: [], failed: true }); },
    );
    return () => { current = false; };
  }, [live, workspace]);

  const records = new Map(remote?.records.map((record) => [record.id, record]));
  for (const record of moduleRecords) {
    if (record.workspaceCode === workspace.code && !records.has(record.id)) records.set(record.id, record);
  }
  const recent = [...records.values()]
    .filter((record) => allowedPages.has(record.page) && record.status !== "Draft")
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const today = localDateFormat.format(new Date());
  const events = recent.filter((record) => record.page === "Events" && record.workflow === "events" && record.date >= today && record.status !== "Closed").reverse();
  const staffRecords = recent.filter((record) => record.page === "Staff & roles");
  const units = (authSession?.workspaces ?? []).filter((unit) => unit.parentCode === workspace.code).slice(0, 3);
  const payroll = connected ? connectedPayroll : workflowsFor("Staff & roles", workspace).some(({ id }) => id === "payroll");
  const empty = live && !remote ? "Loading records…" : remote?.failed ? "Records couldn’t be loaded." : undefined;
  const open = (page: string, label: string) => <button type="button" className={actionClass} onClick={() => setActivePage(page)}>{label}<ArrowRight className="size-3" aria-hidden /></button>;

  return (
    <div aria-label="Workspace overview cards" className={cn("grid items-start gap-5 sm:grid-cols-2", !individual && "xl:grid-cols-3")}>
      <div className="grid min-w-0 gap-5">
        {allowedPages.has("Finance") && <Card title="Accounts" icon={<Banknote className="size-4" />} action={open("Finance", "Account book")}>
          <RecordRows records={recent.filter(({ page, workflow }) => page === "Finance" && workflow === "account-book")} empty={empty ?? "No account entries yet."} />
        </Card>}
        <Card title="Upcoming events" icon={<CalendarDays className="size-4" />} action={open("Events", "Calendar")}>
          <RecordRows records={events} empty={empty ?? "No upcoming events."} />
        </Card>
        <Card title="Current news" icon={<ReceiptText className="size-4" />} action={open("Record book", "Record book")}>
          <RecordRows records={recent.filter(({ page, workflow }) => page === "Record book" && workflow === "announcements")} empty={empty ?? "No announcements yet."} />
        </Card>
      </div>

      <div className="grid min-w-0 gap-5">
        {allowedPages.has("Assets") && <Card title="Recent assets" action={open("Assets", "Asset register")}>
          <RecordRows records={recent.filter(({ page }) => page === "Assets")} empty={empty ?? "No assets recorded yet."} />
        </Card>}
        {allowedPages.has("Staff & roles") && payroll && <Card title="Payroll" action={<Link className={actionClass} to="/staff/$workflow" params={{ workflow: "payroll" }}>View payroll<ArrowRight className="size-3" aria-hidden /></Link>}>
          <RecordRows records={staffRecords.filter(({ workflow }) => workflow === "payroll")} empty={empty ?? "No payroll records yet."} />
        </Card>}
        {allowedPages.has("Staff & roles") && <Card title="Minister appointments" action={<Link className={actionClass} to="/staff/$workflow" params={{ workflow: "appointments" }}>View appointments<ArrowRight className="size-3" aria-hidden /></Link>}>
          <RecordRows records={staffRecords.filter(({ workflow }) => workflow === "appointments")} empty={empty ?? "No appointments recorded yet."} />
        </Card>}
        {(workspace.scope === "headquarters" || workspace.scope === "oversight" || units.length > 0) && <Card title="Connected units" action={open("Settings", "View units")}>
          {units.length ? <ul className="space-y-2">{units.map((unit) => <li key={unit.code} className="rounded-xl bg-[#f4f7f4] px-3 py-2.5">
            <p className="break-words text-sm font-semibold">{unit.name}</p><p className="text-xs text-[#65736b]">{workspaceLevelLabel(unit.level)}</p>
          </li>)}</ul> : <Empty>No linked units yet.</Empty>}
        </Card>}
        {individual && <Card title="Documents" action={open("Documents", "Open documents")}><Empty>Find files shared with your workspace.</Empty></Card>}
      </div>

      {!individual && <div className="grid min-w-0 items-start gap-5 sm:col-span-2 sm:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
        <Card title="Quick logs" action={onCreate && workspace.role !== "viewer" && <button type="button" className={actionClass} onClick={onCreate}><Plus className="size-3.5" aria-hidden />Quick add</button>}>
          <div className="grid grid-cols-2 gap-2.5">
            {quickLinks.filter(({ page }) => allowedPages.has(page)).map(({ label, detail, icon: Icon, page }, index) => (
              <button type="button" key={label} onClick={() => setActivePage(page)} className={cn(
                "flex min-h-24 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]",
                index < 2 ? "border-transparent bg-[var(--brand)] text-white hover:brightness-110" : "border-[var(--brand)]/20 bg-[var(--brand-soft)] text-[var(--brand)] hover:border-[var(--brand)]",
              )}>
                <Icon className="mb-0.5 size-4" aria-hidden /><span className="text-sm font-semibold">{label}</span><span className="text-xs">{detail}</span>
              </button>
            ))}
          </div>
        </Card>
        {allowedPages.has("Staff & roles") && <Card title="Leadership board" dark action={<Link className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:underline" to="/staff/$workflow" params={{ workflow: "roles" }}>View roles<ArrowRight className="size-3" aria-hidden /></Link>}>
          <RecordRows records={staffRecords.filter(({ workflow, status }) => workflow === "roles" && status !== "Closed")} empty={empty ?? "No leadership roles recorded yet."} dark />
        </Card>}
      </div>}
    </div>
  );
}

function Card({ title, icon, action, children, dark }: { title: string; icon?: ReactNode; action: ReactNode; children: ReactNode; dark?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5", dark
      ? "border-transparent bg-[var(--sidebar-surface)] text-white"
      : "panel border-[var(--brand)]/20")}>
      <header className={cn("mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b pb-3", dark ? "border-white/15" : "border-[#e9eeeb]")}>
        <h3 className="flex items-center gap-2 font-display text-base font-semibold">{icon}{title}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-current/5 px-3 py-3 text-sm">{children}</p>;
}

function RecordRows({ records, empty, dark }: { records: ModuleRecord[]; empty: string; dark?: boolean }) {
  if (!records.length) return <Empty>{empty}</Empty>;
  return <ul className="space-y-2">
    {records.slice(0, 3).map((record) => <li key={record.id} className={cn("rounded-xl px-3 py-2.5", dark ? "bg-white/10" : "bg-[#f4f7f4]")}>
      <p className="break-words text-sm font-semibold">{record.title}</p>
      {record.detail && <p className={cn("mt-0.5 line-clamp-2 break-words text-xs", dark ? "text-white/80" : "text-[#65736b]")}>{record.detail}</p>}
      {/^(\d{4}-\d{2}-\d{2})$/.test(record.date) && <time dateTime={record.date} className={cn("mt-1 block text-xs font-medium", dark ? "text-white/75" : "text-[var(--brand)]")}>{dateFormat.format(new Date(record.date + "T00:00:00Z"))}</time>}
    </li>)}
  </ul>;
}
