import { invitationApi } from "./invitation-api";

export const branchFeatureLabels = {
  cards: "Cards",
  permits: "Permits",
  marriage: "Marriage licences",
  shifts: "Shift management",
  payroll: "Payroll",
};
export type BranchFeature = keyof typeof branchFeatureLabels;
export type BranchConfiguration = { features: Record<BranchFeature, boolean>; canEdit: boolean };

const route = (workspace: string) => `/api/workspaces/${encodeURIComponent(workspace)}/branch-settings`;

export const readBranchSettings = (workspace: string) => invitationApi<BranchConfiguration>(route(workspace));

export function updateBranchSetting(workspace: string, feature: BranchFeature, enabled: boolean) {
  return invitationApi<BranchConfiguration>(route(workspace), { method: "POST", body: { feature, enabled } });
}
