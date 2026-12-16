import { useState, type FormEvent } from "react";
import { ChevronRight, Pencil, Plus, UsersRound } from "lucide-react";
import { appointmentPersonId } from "@/lib/staff-roster";
import type { ModuleRecord } from "@/lib/workflows";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTrigger } from "./ui/dialog";

export type SaveStaffAppointment = (
  person: ModuleRecord,
  values: { title: string; detail: string },
  existing?: ModuleRecord,
  draftId?: string,
) => Promise<void>;

export function StaffRoster({ people, appointments, showAppointments, canEdit, busy, query, onSave }: {
  people: ModuleRecord[];
  appointments: ModuleRecord[];
  showAppointments: boolean;
  canEdit: boolean;
  busy: boolean;
  query: string;
  onSave: SaveStaffAppointment;
}) {
  if (!people.length) return (
    <div className="px-5 py-12 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><UsersRound aria-hidden className="size-5" /></span>
      <p className="mt-3 text-sm font-semibold text-[#2d3a34]">{query.trim() ? "No matching people" : busy ? "Loading people…" : "No people in the roster yet"}</p>
      {!query.trim() && !busy && <p className="mt-1 text-xs text-[#65736b]">Add someone in Staff registry or Ordination.</p>}
    </div>
  );

  const byPerson = new Map<string, ModuleRecord[]>();
  if (showAppointments) for (const record of appointments) {
    const key = appointmentPersonId(record);
    if (key) {
      const linked = byPerson.get(key) ?? [];
      linked.push(record);
      byPerson.set(key, linked);
    }
  }

  return (
    <ul aria-label="Staff roster" className="divide-y divide-[#eef1ee]">
      {people.map((person) => {
        const linked = byPerson.get(person.id) ?? [];
        return (
          <li key={person.id}>
            {showAppointments
              ? <AppointmentRow person={person} appointments={linked} canEdit={canEdit} busy={busy} onSave={onSave} />
              : <div className="flex items-center gap-3 px-4 py-3 sm:px-5"><PersonSummary person={person} /></div>}
          </li>
        );
      })}
    </ul>
  );
}

function PersonSummary({ person }: { person: ModuleRecord }) {
  return <>
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><UsersRound aria-hidden className="size-[17px]" /></span>
    <span className="min-w-0 flex-1">
      <span className="block break-words text-sm font-semibold text-[#24352c]">{person.title}</span>
      {person.detail && <span className="mt-0.5 block break-words text-xs text-[#65736b]">{person.detail}</span>}
      <span className="mt-0.5 block text-xs text-[#65736b] sm:hidden">{person.reference} · {person.workflow === "ordination" ? "Ordination" : "Staff registry"}</span>
    </span>
    <span className="hidden shrink-0 text-xs text-[#65736b] sm:block">{person.reference} · {person.workflow === "ordination" ? "Ordination" : "Staff registry"}</span>
  </>;
}

function AppointmentRow({ person, appointments, canEdit, busy, onSave }: {
  person: ModuleRecord;
  appointments: ModuleRecord[];
  canEdit: boolean;
  busy: boolean;
  onSave: SaveStaffAppointment;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`Appointments for ${person.title}, ${person.reference}`}
          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#f6f9f6] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--brand)] sm:px-5">
          <PersonSummary person={person} />
          <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--brand)]" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader title={`Appointments for ${person.title}`} description={person.reference} />
        {open && <AppointmentEditor person={person} appointments={appointments} canEdit={canEdit} busy={busy}
          saving={saving} setSaving={setSaving} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  );
}

function AppointmentEditor({ person, appointments, canEdit, busy, saving, setSaving, onSave }: {
  person: ModuleRecord;
  appointments: ModuleRecord[];
  canEdit: boolean;
  busy: boolean;
  saving: boolean;
  setSaving: (value: boolean) => void;
  onSave: SaveStaffAppointment;
}) {
  const [draft, setDraft] = useState<{ id: string; title: string; detail: string; existing?: ModuleRecord } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const begin = (existing?: ModuleRecord) => {
    setNotice("");
    setError("");
    setDraft({ id: existing?.id ?? crypto.randomUUID(), title: existing?.title ?? "", detail: existing?.detail ?? "", existing });
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !draft.title.trim() || saving || !canEdit) return;
    setSaving(true);
    setError("");
    try {
      await onSave(person, { title: draft.title.trim(), detail: draft.detail.trim() }, draft.existing, draft.id);
      setDraft(null);
      setNotice("Appointment saved.");
    } catch {
      setError("Couldn’t save the appointment. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return <>
    <ul aria-label="Saved appointments" className="divide-y divide-[#eef1ee]">
      {appointments.map((record) => <li key={record.id} className="flex items-start justify-between gap-3 py-3">
        <div className="min-w-0 break-words">
          <p className="text-sm font-semibold text-[#24352c]">{record.title}</p>
          {record.detail && <p className="mt-1 whitespace-pre-wrap text-sm text-[#65736b]">{record.detail}</p>}
        </div>
        {canEdit && <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => begin(record)} aria-label={`Edit ${record.title}`}>
          <Pencil aria-hidden className="size-3.5" />Edit
        </Button>}
      </li>)}
    </ul>
    {!appointments.length && <p className="text-sm text-[#65736b]">{busy ? "Loading appointments…" : "No appointments recorded for this person."}</p>}
    {draft && <form onSubmit={submit} className="mt-4 space-y-3 border-t border-[#eef1ee] pt-4">
      <label className="block text-sm font-medium text-[#24352c]">Appointment or position
        <input autoFocus required maxLength={160} disabled={saving} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          className="mt-1 block h-10 w-full rounded-lg border border-[#dbe2dd] px-3 text-sm focus-visible:outline-[var(--brand)]" />
      </label>
      <label className="block text-sm font-medium text-[#24352c]">Details (optional)
        <textarea rows={3} disabled={saving} value={draft.detail} onChange={(event) => setDraft({ ...draft, detail: event.target.value })}
          className="mt-1 block w-full rounded-lg border border-[#dbe2dd] px-3 py-2 text-sm focus-visible:outline-[var(--brand)]" />
      </label>
      {error && <p role="alert" className="text-sm text-[#9b3f31]">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" disabled={saving} onClick={() => setDraft(null)}>Cancel edit</Button>
        <Button type="submit" disabled={saving || !draft.title.trim()}>{saving ? "Saving…" : "Save appointment"}</Button>
      </div>
    </form>}
    <p role="status" className="mt-2 text-sm text-[var(--brand)]">{notice}</p>
    {!draft && <div className="mt-4 flex flex-wrap justify-end gap-2">
      <DialogClose asChild><Button type="button" variant="outline">Close</Button></DialogClose>
      {canEdit && <Button type="button" onClick={() => begin()}><Plus aria-hidden className="size-4" />Add appointment</Button>}
    </div>}
  </>;
}
