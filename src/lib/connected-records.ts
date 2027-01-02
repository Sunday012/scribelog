import { approveConnectedPerson, createConnectedPerson, readConnectedPeople } from "./connected-people";
import { invitationApi } from "./invitation-api";
import type { AuditEntry, ModuleRecord } from "./workflows";

type RecordInput = Pick<ModuleRecord, "workflow" | "title" | "status" | "date" | "detail" | "memberId" | "appointmentId">;
export type ConnectedRecordsResult = { records: ModuleRecord[]; truncated: boolean; entries?: AuditEntry[]; workflows?: string[] };

const workspaceRoute = (workspace: string) => `/api/workspaces/${encodeURIComponent(workspace)}`;
const recordsRoute = (workspace: string, page: string, action = "") =>
  `${workspaceRoute(workspace)}/records${action}?page=${encodeURIComponent(page)}`;

export async function readConnectedRecords(workspace: string, page: string): Promise<ConnectedRecordsResult> {
  if (page === "People") return readConnectedPeople(workspace);
  if (page === "Activity audit") {
    const { entries } = await invitationApi<{ entries: AuditEntry[] }>(`${workspaceRoute(workspace)}/activity`);
    return { records: [], truncated: false, entries };
  }
  return invitationApi<ConnectedRecordsResult>(recordsRoute(workspace, page));
}

export async function createConnectedRecord(workspace: string, page: string, { workflow, title, status, date, detail, memberId, appointmentId }: RecordInput, staffPersonId?: string) {
  const input = { workflow, title, status, date, detail };
  if (page === "People") return createConnectedPerson(workspace, input);
  const { record } = await invitationApi<{ record: ModuleRecord }>(recordsRoute(workspace, page), {
    method: "POST", body: { ...input, staffPersonId, memberId, appointmentId },
  });
  return record;
}

export async function approveConnectedRecord(workspace: string, page: string, id: string) {
  if (page === "People") return approveConnectedPerson(workspace, id);
  const { record } = await invitationApi<{ record: ModuleRecord }>(recordsRoute(workspace, page, `/${encodeURIComponent(id)}/approve`), {
    method: "POST", body: {},
  });
  return record;
}

export async function updateConnectedAppointment(workspace: string, id: string, values: Pick<ModuleRecord, "title" | "detail">) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(`${workspaceRoute(workspace)}/appointments/${encodeURIComponent(id)}`, {
    method: "POST", body: values,
  });
  return record;
}
