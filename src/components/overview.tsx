import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FileText,
  Landmark,
  MoreHorizontal,
  MoveRight,
  NotebookPen,
  Plus,
  ReceiptText,
  ScrollText,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { activities, events } from "@/lib/data";
import { Button } from "./ui/button";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import { isSupabaseConfigured, loadRecentWorkspaceRecords } from "@/lib/supabase";

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "Africa/Lagos",
});
const todayLabel = dateFormatter.format(new Date());
const quickLogs = [
  { label: "Income", detail: "Record money received", icon: Landmark, page: "Finance" },
  { label: "Expense", detail: "Log a payment", icon: ReceiptText, page: "Finance" },
  { label: "Journal", detail: "Write a ministry note", icon: NotebookPen, page: "Record book" },
  { label: "Register", detail: "Open the people register", icon: ScrollText, page: "People" },
];

const overviewByLevel: Record<string, { metrics: [string, string, string, string][]; structure: [string, string, string][] }> = {
  Headquarters: { metrics: [["Total people", "4,284", "8.2%", "Across the church"], ["Connected units", "12", "3 new", "Under headquarters"], ["Attendance rate", "78.4%", "2.1%", "Overall average"], ["Monthly returns", "₦8.42m", "5.4%", "91% submitted"]], structure: [["Branches", "12", "All active"], ["Ministers & staff", "84", "2 pending review"], ["Units on structure", "50", "Configured by you"]] },
  Branch: { metrics: [["Branch members", "214", "5.8%", "In this branch"], ["Departments", "8", "1 new", "All active"], ["Sunday attendance", "186", "4.3%", "Latest service"], ["Local account", "₦248k", "7.1%", "This month"]], structure: [["Departments", "8", "All active"], ["Workers", "36", "2 on leave"], ["Families", "72", "4 new this year"]] },
};

function overviewFor(level: string) {
  return overviewByLevel[level] ?? { metrics: [["Total people", "—", "—", `Across this ${level.toLowerCase()}`], ["Connected units", "—", "—", "Using your structure"], ["Attendance rate", "—", "—", "No data yet"], ["Returns", "—", "—", "No submissions yet"]], structure: [["Child units", "0", "Set up in Organisation"], ["Workers", "0", "Add staff records"], ["Records", "0", "Start with a module"]] };
}

const startActions = [
  { title: "People", description: "Build your membership register.", icon: UsersRound },
  { title: "Attendance", description: "Open service and meeting registers.", icon: CalendarDays },
  { title: "Finance", description: "Open your account books and returns.", icon: Banknote },
  { title: "Documents", description: "Organise files and media.", icon: FileText },
];

function ChurchWorkspaceOverview({ onCreate }: { onCreate: () => void }) {
  const { workspace, authSession, moduleRecords, setActivePage } = useAppStore();
  const preview = workspace.code.startsWith("preview-");
  const cloud = isSupabaseConfigured && !preview;
  const [recent, setRecent] = useState<Awaited<ReturnType<typeof loadRecentWorkspaceRecords>> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!cloud) return;
    let current = true;
    loadRecentWorkspaceRecords(workspace.code).then((records) => {
      if (current) setRecent(records);
    }).catch(() => {
      if (current) setLoadFailed(true);
    });
    return () => { current = false; };
  }, [cloud, workspace.code]);

  const activity = cloud ? recent ?? [] : moduleRecords
    .filter((record) => record.workspaceCode === workspace.code)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-[var(--brand)]">{preview ? "Local preview" : todayLabel}</p>
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-[#16271f]">{workspace.name}</h2>
          <p className="mt-2 text-sm text-[#65736b]">Welcome, {authSession?.administrator ?? "Administrator"}.</p>
        </div>
        <Button variant="outline" onClick={onCreate}><Plus className="size-4" />Quick add</Button>
      </section>

      <section className="panel flex flex-col items-start justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><Building2 className="size-5" /></span>
          <div>
            <h3 className="font-display text-lg font-semibold text-[#213229]">Church structure</h3>
            <p className="mt-1 max-w-lg text-sm text-[#65736b]">Manage your headquarters profile, branches, and custom levels.</p>
          </div>
        </div>
        <Button onClick={() => setActivePage("Organisation")}>Manage church structure<ArrowRight className="size-4" /></Button>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel overflow-hidden">
          <PanelHeader title="Quick access" description="Open the tools you use most." />
          <ul className="divide-y divide-[#e9eeeb] px-5 pb-3 sm:px-6">
            {startActions.map(({ title, description, icon: Icon }) => (
              <li key={title}>
                <button type="button" onClick={() => setActivePage(title)} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-[var(--brand-soft)]">
                  <Icon className="size-4 shrink-0 text-[var(--brand)]" aria-hidden />
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-[#65736b]">{description}</span></span>
                  <ChevronRight className="size-4 shrink-0 text-[#65736b]" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel overflow-hidden">
          <PanelHeader title="Recent records" description="The latest entries in this workspace." />
          {activity.length > 0 ? (
            <ul className="divide-y divide-[#e9eeeb] px-5 pb-3 sm:px-6">
              {activity.map(({ id, page, title }) => (
                <li key={id} className="flex items-center gap-3 py-3">
                  <FileText className="size-4 shrink-0 text-[var(--brand)]" aria-hidden />
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block text-xs text-[#65736b]">{page}</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="mx-5 mb-5 rounded-xl bg-[#f5f7f5] p-4 text-sm text-[#65736b] sm:mx-6">
              {loadFailed ? "Couldn’t load recent records." : cloud && !recent ? "Loading recent records…" : "No records yet. New entries will appear here as you use the workspace."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export function Overview({ onCreate }: { onCreate: () => void }) {
  const { workspace, authSession, setActivePage } = useAppStore();
  if (workspace.code.startsWith("preview-") || workspace.code.startsWith("church-")) {
    return <ChurchWorkspaceOverview key={workspace.code} onCreate={onCreate} />;
  }
  const overview = overviewFor(workspace.level);
  return <div className="space-y-6">
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><div className="mb-2 inline-flex rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-[var(--brand)]">{workspace.level} command workspace</div><p className="mb-1 text-sm font-medium text-[#78847d]">{todayLabel}</p><h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#16271f] sm:text-[28px]">Good evening, {authSession?.administrator.split(" ")[0] ?? "Administrator"}.</h2><p className="mt-1.5 text-sm text-[#718078]">Here’s what’s happening across {workspace.name}.</p></div>
      <div className="flex gap-2"><Button variant="outline" onClick={() => setActivePage("Documents")}><FileText className="size-4" /> View reports</Button><Button onClick={onCreate}><Plus className="size-4" /> Quick add</Button></div>
    </section>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {overview.metrics.map(([title, value, change, note], index) => <Metric key={title} title={title} value={value} change={change} trend={index === 3 ? "down" : "up"} note={note} icon={[UsersRound, Building2, CheckCircle2, Banknote][index]} tone={["green", "amber", "blue", "purple"][index]} />)}
    </section>

    <section className="panel overflow-hidden">
      <PanelHeader title="Quick logs" description="Common records from the dashboard sketch" />
      <div className="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-4 sm:px-6 sm:pb-6">
        {quickLogs.map(({ label, detail, icon: Icon, page }) => <button key={label} onClick={() => setActivePage(page)} className="group rounded-2xl border border-[#e5e9e6] bg-[#fafbfa] p-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--brand)]/30 hover:bg-[var(--brand-soft)] sm:p-4"><span className="grid size-9 place-items-center rounded-xl bg-white text-[var(--brand)] shadow-sm"><Icon className="size-[17px]" /></span><span className="mt-3 block text-sm font-bold text-[#26352d]">{label}</span><span className="mt-0.5 block text-[10px] leading-4 text-[#869189]">{detail}</span></button>)}
      </div>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <div className="panel overflow-hidden">
        <PanelHeader title="Membership growth" description="New registrations over the last 6 months" action="View people" onAction={() => setActivePage("People")} />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6"><GrowthChart /></div>
      </div>
      <div className="panel overflow-hidden">
        <PanelHeader title="Organisation" description="Your connected church structure" action="Manage" onAction={() => setActivePage("Organisation")} />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="relative space-y-2">
            {overview.structure.map(([label, value, detail], index) => <button key={label} onClick={() => setActivePage("Organisation")} className="group flex w-full items-center gap-3 rounded-xl border border-[#e8ebe8] p-3 text-left transition hover:border-[var(--brand)]/30 hover:bg-[var(--brand-soft)]"><span className={cn("grid size-9 place-items-center rounded-lg text-xs font-black", ["bg-[#e0eee8] text-[#26705a]", "bg-[#f2ead8] text-[#8a6420]", "bg-[#e1e9f4] text-[#456b9c]"][index])}>{label[0]}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-[#26352d]">{label}</span><span className="block truncate text-[11px] text-[#829087]">{detail}</span></span><strong className="font-display text-lg text-[#24342c]">{value}</strong><ChevronRight className="size-4 text-[#b3bbb5] transition group-hover:translate-x-0.5 group-hover:text-[var(--brand)]" /></button>)}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f5f7f5] px-3 py-2.5 text-xs text-[#6f7c74]"><span className="size-2 rounded-full bg-[#56a681]" /><span className="flex-1">All systems connected</span><span className="font-semibold text-[#516159]">Last sync just now</span></div>
        </div>
      </div>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
      <div className="panel overflow-hidden"><PanelHeader title="Recent activity" description="Latest updates across your workspace" action="View all" /><div className="divide-y divide-[#eef1ee] px-5 pb-2 sm:px-6">{activities.map((activity) => <div key={activity.title} className="flex gap-3.5 py-4"><span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl", activity.type === "person" ? "bg-[#e4f0eb] text-[#2b755e]" : activity.type === "finance" ? "bg-[#f4ecd9] text-[#8d681f]" : activity.type === "transfer" ? "bg-[#e5ebf5] text-[#4c6f9f]" : "bg-[#eee6f0] text-[#795881]")}>{activity.type === "person" ? <UserRoundPlus className="size-4" /> : activity.type === "finance" ? <CircleDollarSign className="size-4" /> : activity.type === "transfer" ? <MoveRight className="size-4" /> : <CalendarDays className="size-4" />}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#26352d]">{activity.title}</span><span className="mt-0.5 block truncate text-xs text-[#7e8a83]">{activity.detail}</span></span><span className="shrink-0 text-[10px] font-medium text-[#a0a9a3]">{activity.time}</span></div>)}</div></div>
      <div className="panel overflow-hidden"><PanelHeader title="Upcoming events" description="Your schedule for December" action="Calendar" onAction={() => setActivePage("Events")} /><div className="space-y-1 px-5 pb-5 sm:px-6 sm:pb-6">{events.map((event) => <button key={event.name} onClick={() => setActivePage("Events")} className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#f5f7f5]"><span className={cn("grid w-11 shrink-0 place-items-center rounded-xl py-1.5", event.color === "green" ? "bg-[#e4f0eb] text-[#276e58]" : event.color === "amber" ? "bg-[#f5ecd9] text-[#8b661e]" : "bg-[#e4ebf5] text-[#486b9a]")}><strong className="font-display text-base leading-none">{event.day}</strong><small className="mt-1 text-[8px] font-black tracking-[0.1em]">{event.month}</small></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#29372f]">{event.name}</span><span className="mt-0.5 block truncate text-[11px] text-[#849088]">{event.meta}</span></span><ChevronRight className="size-4 text-[#bac1bc] opacity-0 transition group-hover:opacity-100" /></button>)}</div></div>
    </section>
  </div>;
}

function Metric({ title, value, change, trend, note, icon: Icon, tone }: { title: string; value: string; change: string; trend: "up" | "down"; note: string; icon: typeof UsersRound; tone: string }) {
  const tones: Record<string, string> = { green: "bg-[#e2efe9] text-[#28735b]", amber: "bg-[#f4ead5] text-[#956b1f]", blue: "bg-[#e3eaf4] text-[#4d70a0]", purple: "bg-[#ece5ef] text-[#785880]" };
  return <div className="panel p-4 sm:p-5"><div className="flex items-start justify-between"><span className={cn("grid size-10 place-items-center rounded-xl", tones[tone])}><Icon className="size-[18px]" /></span><button aria-label={`More options for ${title}`} className="rounded-lg p-1 text-[#a5ada8] hover:bg-[#f0f3f1]"><MoreHorizontal className="size-4" /></button></div><div className="mt-4 text-xs font-semibold text-[#7d8982]">{title}</div><div className="mt-1 flex items-end gap-2"><strong className="font-display text-[27px] font-semibold tracking-[-0.04em] text-[#192a22]">{value}</strong><span className={cn("mb-1 flex items-center text-[10px] font-bold", trend === "up" ? "text-[#3b8b6c]" : "text-[#c06853]")}>{trend === "up" ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{change}</span></div><div className="mt-1 text-[10px] text-[#9aa39d]">{note}</div></div>;
}

function PanelHeader({ title, description, action, onAction }: { title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="flex items-start justify-between px-5 pb-4 pt-5 sm:px-6 sm:pt-6"><div><h3 className="font-display text-[16px] font-semibold text-[#213229]">{title}</h3><p className="mt-0.5 text-[11px] text-[#87928b]">{description}</p></div>{action && <button onClick={onAction} className="flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:underline">{action}<ArrowRight className="size-3" /></button>}</div>;
}

function GrowthChart() {
  const values = [128, 178, 156, 232, 252, 318];
  const labels = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const points = values.map((value, index) => `${index * 120 + 16},${180 - ((value - 100) / 240) * 145}`).join(" ");
  const areaPoints = `16,180 ${points} 616,180`;
  return <div className="relative h-[220px] w-full pt-2">
    <div className="absolute inset-x-0 top-3 flex h-[160px] flex-col justify-between">{[400, 300, 200, 100].map((n) => <div key={n} className="flex items-center gap-3"><span className="w-7 text-right text-[9px] text-[#a0a9a3]">{n}</span><span className="h-px flex-1 bg-[#edf0ed]" /></div>)}</div>
    <svg viewBox="0 0 640 200" preserveAspectRatio="none" className="absolute left-8 right-1 top-2 h-[170px] w-[calc(100%-2.25rem)] overflow-visible"><defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--brand)" stopOpacity=".2" /><stop offset="1" stopColor="var(--brand)" stopOpacity="0" /></linearGradient></defs><polygon points={areaPoints} fill="url(#chart-fill)" /><polyline points={points} fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{values.map((value, index) => <g key={value}><circle cx={index * 120 + 16} cy={180 - ((value - 100) / 240) * 145} r="6" fill="white" stroke="var(--brand)" strokeWidth="3" /></g>)}</svg>
    <div className="absolute bottom-0 left-10 right-2 flex justify-between">{labels.map((label) => <span key={label} className="text-[10px] font-medium text-[#8c9690]">{label}</span>)}</div>
    <div className="absolute right-[3%] top-1 rounded-lg bg-[#173f35] px-2.5 py-1.5 text-[9px] font-bold text-white shadow-lg">318 members</div>
  </div>;
}
