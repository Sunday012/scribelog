import { Link } from "@tanstack/react-router";
import { BadgeCheck, Banknote, CalendarClock, CalendarDays, ChevronRight, FileText, ShieldAlert, UserCheck, UsersRound, type LucideIcon } from "lucide-react";
import { workspaceLevelLabel } from "@/lib/display-labels";
import type { WorkflowDefinition } from "@/lib/workflows";

const icons: Record<string, LucideIcon> = {
  staff: UsersRound,
  appointments: UserCheck,
  roles: BadgeCheck,
  leave: CalendarDays,
  discipline: ShieldAlert,
  shifts: CalendarClock,
  payroll: Banknote,
  retirement: FileText,
};

export const staffActions: Record<string, string> = {
  staff: "Register staff member",
  appointments: "Add appointment",
  ordination: "Add ordination",
  roles: "Add role",
  leave: "Add leave record",
  discipline: "Add disciplinary action",
  shifts: "Add shift record",
  payroll: "Add payroll record",
  retirement: "Add retirement record",
};

export function StaffCategories({ level, workflows, counts, loading, unavailable }: {
  level: string;
  workflows: WorkflowDefinition[];
  counts: Record<string, number>;
  loading: boolean;
  unavailable: boolean;
}) {
  return <div className="space-y-6">
    <section>
      <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]">
        <span aria-hidden="true" className="h-px w-5 bg-[var(--brand)]" />{workspaceLevelLabel(level)} workspace
      </p>
      <h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">Staff, ministers &amp; roles</h2>
      <p className="mt-1.5 text-sm text-[#65736b]">Appointments, leave, shifts, payroll, retirement and disciplinary actions.</p>
    </section>
    <nav aria-label="Staff categories" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {workflows.filter(({ id }) => id !== "ordination").map(({ id, label, description }) => {
        const Icon = icons[id] ?? FileText;
        return <Link key={id} to="/staff/$workflow" params={{ workflow: id }}
          aria-label={label}
          className="panel group flex min-h-32 flex-col gap-3 p-4 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]">
          <span className="flex items-start justify-between gap-2">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><Icon className="size-[17px]" /></span>
            {!loading && !unavailable && <span aria-hidden="true" className="rounded-full bg-[#eff3ef] px-2 py-0.5 text-xs font-semibold text-[#52635a]">{counts[id] ?? 0}</span>}
          </span>
          <span className="flex min-w-0 items-end justify-between gap-2">
            <span>
              <span className="block text-sm font-semibold text-[#24352c]">{label}</span>
              <span className="mt-1 block text-xs leading-4 text-[#65736b]">{description}</span>
            </span>
            <ChevronRight aria-hidden="true" className="mb-0.5 size-4 shrink-0 text-[var(--brand)]" />
          </span>
        </Link>;
      })}
    </nav>
    {unavailable && <p role="status" className="text-sm text-[#65736b]">Couldn’t load the staff roster.</p>}
  </div>;
}
