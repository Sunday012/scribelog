import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { readMemberDirectory } from "@/lib/connected-people";
import type { ModuleRecord } from "@/lib/workflows";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { PillSelect } from "./ui/pill-select";
import { RecordField, todayInLagos } from "./people-record-dialog";
import { staffActions } from "./staff-categories";

type LinkedRecord = Pick<ModuleRecord, "workflow" | "title" | "status" | "date" | "detail" | "memberId" | "appointmentId">;

export function LinkedStaffDialog({ workflow, workspace, appointments, onSave, onClose }: {
  workflow: string;
  workspace: string;
  appointments: ModuleRecord[];
  onSave: (record: LinkedRecord) => Promise<void>;
  onClose: () => void;
}) {
  const retirement = workflow === "retirement";
  const [directory, setDirectory] = useState<Pick<ModuleRecord, "id" | "title">[]>();
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayInLagos);
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const eligible = appointments.filter(({ status }) => status === "Active" || status === "Approved");
  const options = retirement ? eligible.map((record) => ({
    value: record.id, label: [record.fields?.Member || record.fields?.["Staff member"], record.title, record.date].filter(Boolean).join(" · "),
  })) : (directory ?? []).map(({ id: value, title: label }) => ({ value, label }));

  useEffect(() => {
    if (retirement) return;
    let active = true;
    void readMemberDirectory(workspace).then(
      (members) => { if (active) setDirectory(members); },
      (failure: Error) => { if (active) setLoadError(failure.message || "Couldn’t load the members list."); },
    );
    return () => { active = false; };
  }, [retirement, workspace, retry]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choice = options.find(({ value }) => value === id);
    if (!choice || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSave({ workflow, title: title.trim() || choice.label.slice(0, 140), date, detail: detail.trim(), status: "Draft",
        memberId: retirement ? undefined : id, appointmentId: retirement ? id : undefined });
      toast.success("Record saved.");
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t save this record.");
    } finally {
      setBusy(false);
    }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-h-[92dvh] overflow-y-auto">
      <DialogHeader title={staffActions[workflow]} description={retirement ? "Select an active or approved appointment." : "Select someone from this workspace’s members list."} />
      <form className="space-y-4" onSubmit={submit}>
        {loadError && <div role="alert" className="space-y-2 text-sm text-red-700">{loadError}
          <Button type="button" variant="outline" onClick={() => { setLoadError(""); setRetry((value) => value + 1); }}>Try again</Button>
        </div>}
        {!retirement && !directory && !loadError && <p role="status" className="text-sm text-[#65736b]">Loading members…</p>}
        {!!options.length && <PillSelect label={retirement ? "Appointment" : "Member"} value={id} onValueChange={setId}
          placeholder={retirement ? "Choose an appointment" : "Choose a member"} options={options} required disabled={busy} />}
        {(retirement || directory) && !options.length && <p className="text-sm text-[#65736b]">
          {retirement ? "No active or approved appointments are available." : "Register a member in People to continue."}
        </p>}
        <RecordField label={workflow === "appointments" ? "Appointment or role" : "Record title (optional)"} value={title} onChange={setTitle} required={workflow === "appointments"} />
        <RecordField label="Date" type="date" value={date} onChange={setDate} required />
        <label className="block text-sm font-medium">Details
          <textarea value={detail} onChange={(event) => setDetail(event.target.value)} maxLength={700}
            rows={3} className="mt-1 block w-full rounded-xl border border-[#dbe3dd] p-3" />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!id || busy}>{busy ? "Saving…" : "Save record"}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
