import { invitationApi } from "./invitation-api";
import type { ModuleRecord } from "./workflows";

export type ConnectedPeopleResult = { records: ModuleRecord[]; truncated: boolean; workflows?: string[] };
type PeopleInput = Pick<ModuleRecord, "workflow" | "title" | "status" | "date" | "detail">;
const route = (workspace: string) => `/api/workspaces/${encodeURIComponent(workspace)}/people`;

export const readConnectedPeople = (workspace: string) => invitationApi<ConnectedPeopleResult>(route(workspace));

export async function createConnectedPerson(workspace: string, { workflow, title, status, date, detail }: PeopleInput) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(route(workspace), {
    method: "POST", body: { workflow, title, status, date, detail },
  });
  return record;
}

export async function approveConnectedPerson(workspace: string, id: string) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(`${route(workspace)}/${encodeURIComponent(id)}/approve`, { method: "POST", body: {} });
  return record;
}
