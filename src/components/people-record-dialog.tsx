import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { ModuleRecord } from "@/lib/workflows";
import type { PeopleInput } from "@/lib/connected-people";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { PillSelect } from "./ui/pill-select";
import { MembershipDocumentPreview } from "./membership-document";

export const memberRegisters = [
  { value: "communicants", label: "Communicants" },
  { value: "baptism", label: "Baptism" },
  { value: "tithers", label: "Tithers" },
];

export const todayInLagos = () => new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

const fieldClass = "h-11 w-full rounded-xl border border-[#dbe3dd] bg-white px-3 text-sm focus-visible:outline-[var(--brand)]";

export function RecordField({ label, value, onChange, type = "text", required, maxLength = 140 }: {
  label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; maxLength?: number;
}) {
  return <label className="block min-w-0 text-sm font-medium">
    <span className="mb-1.5 block">{label}</span>
    <input className={fieldClass} value={value} type={type} required={required} maxLength={maxLength}
      onChange={(event) => onChange(event.target.value)} />
  </label>;
}

type Choice = { id: string; title: string };
export type PeopleDraft = { workflow: string; memberId?: string; departmentId?: string; cardType?: string; existing?: ModuleRecord };
const actions: Record<string, string> = {
  members: "Register member", communicants: "Add communicant", baptism: "Record baptism",
  tithers: "Add tither", cards: "Issue card", permits: "Issue transfer permit", marriage: "Add marriage record", departments: "Create department",
};

export function PeopleRecordDialog({ draft, church, members, departments, records, cardsEnabled, onSave, onClose }: {
  draft: PeopleDraft;
  church: string;
  members: Choice[];
  departments: ModuleRecord[];
  records: ModuleRecord[];
  cardsEnabled: boolean;
  onSave: (input: PeopleInput) => Promise<void>;
  onClose: () => void;
}) {
  const { workflow, existing } = draft;
  const document = ["cards", "permits", "marriage"].includes(workflow);
  const [memberId, setMemberId] = useState(existing?.memberId ?? draft.memberId ?? "");
  const [departmentId, setDepartmentId] = useState(draft.departmentId ?? "");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [date, setDate] = useState(existing?.date ?? todayInLagos());
  const [detail, setDetail] = useState(existing?.detail ?? "");
  const [enrolments, setEnrolments] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstCardType = memberRegisters.find(({ value }) => records.some((record) =>
    record.workflow === value && record.status !== "Closed" && (!draft.memberId || record.memberId === draft.memberId)))?.value;
  const [fields, setFields] = useState<Record<string, string>>(() => ({
    ...(workflow === "cards" ? { "Card type": draft.cardType ?? firstCardType ?? "communicants", "Card accent": "Forest" } : {}),
    ...(workflow === "permits" ? { "Permit type": "TNL", "Card accent": "Forest", "Stamp style": "None" } : {}),
    ...(workflow === "marriage" ? { "Certificate theme": "Classic", Seal: "None",
      ...(draft.memberId ? { "First partner": members.find(({ id }) => id === draft.memberId)?.title ?? "" } : {}),
      ...(existing && !existing.fields?.["First partner"] ? { "First partner": existing.title } : {}) } : {}),
    ...existing?.fields,
  }));
  const memberName = members.find(({ id }) => id === memberId)?.title ?? "";
  const assignment = workflow === "departments" && Boolean(draft.memberId || draft.departmentId);
  const needsMember = ["communicants", "baptism", "tithers", "cards", "permits"].includes(workflow) || assignment;
  const memberChoices = workflow === "cards" ? members.filter(({ id }) => records.some((record) =>
    record.memberId === id && record.workflow === fields["Card type"] && record.status !== "Closed")) : members;
  const recordTitle = workflow === "marriage"
    ? [fields["First partner"], fields["Second partner"]].filter(Boolean).join(" & ")
    : needsMember ? memberName : title;
  const formTitle = existing ? workflow === "members" ? "Edit member details" : "Edit marriage record"
    : assignment ? "Assign to department" : actions[workflow] ?? "Add record";

  const change = (label: string, value: string) => setFields((previous) => ({ ...previous, [label]: value }));
  const field = (label: string, options?: { required?: boolean; type?: string }) => <RecordField key={label} label={label}
    value={fields[label] ?? ""} onChange={(value) => change(label, value)} maxLength={label.endsWith("partner") ? 65 : 240}
    required={options?.required} type={options?.type} />;
  const select = (label: string, values: string[]) => <PillSelect label={label} value={fields[label] ?? ""} onValueChange={(value) => change(label, value)}
    options={values.map((value) => ({ value, label: value }))} />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if ((needsMember && !memberId) || (assignment && !departmentId)) {
      setError("Choose the member and any required department.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSave({ workflow, title: recordTitle.trim(), date, detail: detail.trim(),
        status: workflow === "marriage" ? "Draft" : document ? "Approved" : "Active",
        memberId: memberId || undefined, departmentId: departmentId && departmentId !== "none" ? departmentId : undefined,
        fields: workflow === "members" || document ? fields : undefined,
        enrolments: workflow === "members" && !existing ? enrolments : undefined });
      toast.success(document && workflow !== "marriage" ? "Document issued." : "Record saved.");
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t save this record.");
    } finally {
      setBusy(false);
    }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent className={`max-h-[92dvh] overflow-y-auto ${document ? "sm:max-w-5xl" : "sm:max-w-2xl"}`}>
      <DialogHeader title={formTitle} description={church} />
      <form onSubmit={submit} className={document ? "grid items-start gap-6 lg:grid-cols-2" : "space-y-5"}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {workflow === "cards" && <PillSelect label="Card type" value={fields["Card type"] ?? ""} disabled={Boolean(draft.cardType) || busy}
            onValueChange={(value) => { change("Card type", value); if (!draft.memberId) setMemberId(""); }}
            options={draft.memberId ? memberRegisters.filter(({ value }) => records.some((record) =>
              record.memberId === draft.memberId && record.workflow === value && record.status !== "Closed")) : memberRegisters} />}
          {(needsMember || workflow === "marriage") && <PillSelect label={workflow === "marriage" ? "Link a member (optional)" : "Member"}
            value={memberId} onValueChange={(value) => {
              setMemberId(value);
              if (workflow === "marriage") change("First partner", members.find(({ id }) => id === value)?.title ?? "");
            }} placeholder="Choose a member" required={needsMember} disabled={Boolean(draft.memberId) || busy}
            options={memberChoices.map(({ id, title: label }) => ({ value: id, label }))} />}
          {workflow === "cards" && !memberChoices.length && <p className="text-sm text-[#65736b]">Add a member to this register before issuing their card.</p>}
          {assignment && <PillSelect label="Department" value={departmentId} onValueChange={setDepartmentId} placeholder="Choose a department"
            required disabled={Boolean(draft.departmentId) || busy}
            options={departments.map(({ id, title: label }) => ({ value: id, label }))} />}
          {!needsMember && workflow !== "marriage" && <RecordField label={workflow === "members" ? "Full name" : "Department name"}
            required value={title} onChange={setTitle} />}
          <RecordField label={workflow === "marriage" ? "Ceremony date" : document ? "Issue date" : workflow === "members" ? "Date joined" : "Date"}
            type="date" required value={date} onChange={setDate} />
          {workflow === "members" && <>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("Address")}{field("City")}{field("State")}{field("Phone", { type: "tel" })}
              {field("Alternate phone", { type: "tel" })}{field("Email", { type: "email" })}
              {field("Date of birth", { type: "date" })}{field("Emergency contact")}{field("Emergency phone", { type: "tel" })}
            </div>
            {!existing && departments.length > 0 && <PillSelect label="Department (optional)" value={departmentId} onValueChange={setDepartmentId}
              placeholder="Choose a department" options={[{ value: "none", label: "No department" }, ...departments.map(({ id, title: label }) => ({ value: id, label }))]} />}
            {!existing && <div className="space-y-2">
              <p className="text-sm font-semibold">Add to registers</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {memberRegisters.map(({ value, label }) => <label key={value} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="accent-[var(--brand)]" checked={enrolments.includes(value)} onChange={(event) => {
                    setEnrolments(event.target.checked ? [...enrolments, value] : enrolments.filter((register) => register !== value));
                  }} />{label}
                </label>)}
              </div>
            </div>}
          </>}
          {workflow === "cards" && <>{field("Signatory")}{select("Card accent", ["Forest", "Navy", "Burgundy"])}</>}
          {workflow === "permits" && <>
            <PillSelect label="Permit type" value={fields["Permit type"]} onValueChange={(value) => change("Permit type", value)}
              options={[{ value: "TNL", label: "TNL transfer letter" }, ...(cardsEnabled ? [{ value: "ISV", label: "ISV transfer card" }] : [])]} />
            <div className="grid gap-4 sm:grid-cols-2">
              {field("Receiving church", { required: true })}{field("Receiving location")}
              {select("Member standing", ["Member in good standing", "Communicant member", "Regular member"])}
              {field("Pastor", { required: true })}{field("Permit number")}
              {fields["Permit type"] === "ISV" && <>{select("Card accent", ["Forest", "Navy", "Burgundy"])}{select("Stamp style", ["None", "Round seal"])}</>}
            </div>
          </>}
          {workflow === "marriage" && <div className="grid gap-4 sm:grid-cols-2">
            {field("First partner", { required: true })}{field("Second partner", { required: true })}
            {field("Venue", { required: true })}{field("Officiant", { required: true })}{field("Witness", { required: true })}
            {select("Certificate theme", ["Classic", "Botanical"])}{select("Seal", ["None", "Interlocking rings", "Church seal"])}
          </div>}
          <label className="block text-sm font-medium">
            <span className="mb-1.5 block">Notes (optional)</span>
            <textarea className="w-full rounded-xl border border-[#dbe3dd] p-3 text-sm" rows={3} maxLength={700} value={detail} onChange={(event) => setDetail(event.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : existing ? "Save changes" : formTitle}</Button>
          </div>
        </fieldset>
        {document && <MembershipDocumentPreview record={{ workflow, title: recordTitle, date, detail, fields, reference: "" }} church={church} />}
      </form>
    </DialogContent>
  </Dialog>;
}
