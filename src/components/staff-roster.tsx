import { useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import type { ModuleRecord } from "@/lib/workflows";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader } from "./ui/dialog";

export type SaveStaffAppointment = (
  person: ModuleRecord,
  values: { title: string; detail: string },
  existing?: ModuleRecord,
  draftId?: string,
) => Promise<void>;

export function StaffAppointmentDialog({ person, appointments, canEdit, busy, onSave, onClose }: {
  person: ModuleRecord;
  appointments: ModuleRecord[];
  canEdit: boolean;
  busy: boolean;
  onSave: SaveStaffAppointment;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open onOpenChange={(next) => { if (!next && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader title={`Appointments for ${person.title}`} description={person.reference} />
        <AppointmentEditor person={person} appointments={appointments} canEdit={canEdit} busy={busy}
          saving={saving} setSaving={setSaving} onSave={onSave} />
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
