import { invitationApi } from "./invitation-api";
import type { ModuleRecord } from "./workflows";

export type ConnectedPeopleResult = { records: ModuleRecord[]; truncated: boolean; workflows?: string[] };
export type PeopleInput = Pick<ModuleRecord, "workflow" | "title" | "status" | "date" | "detail" | "fields" | "memberId" | "departmentId"> & { enrolments?: string[] };
export type MemberProfile = { member: ModuleRecord; records: ModuleRecord[]; workflows: string[] };
const route = (workspace: string) => `/api/workspaces/${encodeURIComponent(workspace)}/people`;

export const readConnectedPeople = (workspace: string) => invitationApi<ConnectedPeopleResult>(route(workspace));

export const readMemberProfile = (workspace: string, id: string) => invitationApi<MemberProfile>(`${route(workspace)}/member/${encodeURIComponent(id)}`);
export const readMemberDirectory = async (workspace: string) => {
  const { members } = await invitationApi<{ members: Pick<ModuleRecord, "id" | "title">[] }>(`${route(workspace)}/directory`);
  return members;
};

export async function createConnectedPerson(workspace: string, input: PeopleInput) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(route(workspace), {
    method: "POST", body: input,
  });
  return record;
}

export async function approveConnectedPerson(workspace: string, id: string) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(`${route(workspace)}/${encodeURIComponent(id)}/approve`, { method: "POST", body: {} });
  return record;
}

export async function updateConnectedPerson(workspace: string, id: string, input: PeopleInput) {
  const { record } = await invitationApi<{ record: ModuleRecord }>(
    `${route(workspace)}/${encodeURIComponent(id)}/update`, { method: "POST", body: input },
  );
  return record;
}
