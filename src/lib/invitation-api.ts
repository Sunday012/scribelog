import type { WorkspaceIdentity } from "./data";

type WorkspaceRow = { id: string; name: string; tier: string; parent_id: string | null; role: "owner" | "admin" | "viewer" };
export type InvitationUser = { id: string; name: string; email: string };
export type InvitationRecord = {
  id: string;
  email: string | null;
  role: "viewer" | "admin";
  setup_level_id?: string | null;
  setup_tier?: string;
  can_copy?: boolean;
  created_at: string;
  expires_at: string;
  status: "Active" | "Used" | "Expired" | "Revoked" | "Inactive";
};
export type InvitationHistoryResult = { invitations: InvitationRecord[]; hasMore: boolean };

export async function invitationApi<T>(path: string, options?: { method?: "POST" | "DELETE"; body?: object }): Promise<T> {
  const response = await fetch(path, {
    method: options?.method,
    credentials: "same-origin",
    cache: "no-store",
    headers: options?.body ? { "Content-Type": "application/json" } : undefined,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null && path !== "/api/auth/get-session") {
    throw new Error(data?.message || data?.error || "The invitation service is temporarily unavailable.");
  }
  return data as T;
}

export async function invitationWorkspaces(user: InvitationUser): Promise<WorkspaceIdentity[]> {
  const { workspaces } = await invitationApi<{ workspaces: WorkspaceRow[] }>("/api/workspaces");
  return workspaces.map((row) => ({
    code: row.id, name: row.name, level: row.tier, parentCode: row.parent_id, role: row.role,
    scope: row.parent_id ? "congregation" : "headquarters",
    administrator: user.name, email: user.email,
  }));
}
