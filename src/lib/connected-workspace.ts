export const connectedWorkspaceEnabled = import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true";

export function connectedDashboardUrl(workspaceId?: string) {
  return workspaceId ? "/dashboard?" + new URLSearchParams({ workspace: workspaceId }) : "/dashboard";
}
