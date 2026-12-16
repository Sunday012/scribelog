import type { ModuleRecord } from "./workflows";

export const staffPersonKey = "staff_person_id";

export function staffRoster(records: ModuleRecord[]) {
  return records.filter((record) => record.page === "Staff & roles" && (record.workflow === "staff" || record.workflow === "ordination"))
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}

export function appointmentPersonId(record: ModuleRecord) {
  return record.workflow === "appointments" ? record.fields?.[staffPersonKey] : undefined;
}
