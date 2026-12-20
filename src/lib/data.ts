import {
  Banknote,
  BookOpenText,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileArchive,
  FileBarChart,
  Gavel,
  History,
  LayoutDashboard,
  MapPinned,
  MessageSquareText,
  Settings,
  UserRoundCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type WorkspaceLevel = string;
export type WorkspaceScope = "headquarters" | "oversight" | "congregation" | "individual";

export interface HierarchyLevel {
  id: string;
  name: string;
  description: string;
}

export const defaultHierarchyLevels: HierarchyLevel[] = [
  { id: "headquarters", name: "Main branch", description: "The central administrative and oversight unit" },
  { id: "branch", name: "Branch", description: "A local church unit connected to its parent" },
];

export interface WorkspaceIdentity {
  name: string;
  level: WorkspaceLevel;
  code: string;
  role: string;
  administrator: string;
  email: string;
  authorizationCode?: string;
  parentCode?: string | null;
  hierarchyLevelId?: string | null;
  scope?: WorkspaceScope;
}

export function isRootWorkspace(workspace: WorkspaceIdentity) {
  return workspace.parentCode !== undefined
    ? workspace.parentCode === null
    : ["headquarters", "field"].includes(workspace.level.toLowerCase());
}

export interface NavItem {
  label: string;
  icon: LucideIcon;
  count?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  { label: "Workspace", items: [{ label: "Overview", icon: LayoutDashboard }, { label: "Settings", icon: Settings }] },
  {
    label: "Administration",
    items: [
      { label: "Organisation", icon: Building2 },
      { label: "People", icon: UsersRound, count: 12 },
      { label: "Staff & roles", icon: UserRoundCog },
      { label: "Ministry plan", icon: ClipboardCheck },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Attendance", icon: CalendarDays },
      { label: "Finance", icon: Banknote },
      { label: "Assets", icon: Boxes },
      { label: "Meetings", icon: MessageSquareText },
      { label: "Events", icon: MapPinned },
    ],
  },
  {
    label: "Records",
    items: [
      { label: "Record book", icon: BookOpenText },
      { label: "Documents", icon: FileArchive },
      { label: "Sanctions", icon: Gavel },
      { label: "Reports & returns", icon: FileBarChart },
      { label: "Activity audit", icon: History },
    ],
  },
];

export const people = [
  { name: "Michael A. Osei", initials: "MO", id: "SL-00412", role: "Lead Pastor", unit: "Grace Community Branch", status: "Active", tone: "amber" },
  { name: "Grace Oluwaseun", initials: "GO", id: "SL-00684", role: "Administrator", unit: "Central Main Branch", status: "Active", tone: "teal" },
  { name: "Daniel Chukwu", initials: "DC", id: "SL-00891", role: "Associate Pastor", unit: "Grace Community Branch", status: "On leave", tone: "blue" },
  { name: "Esther Bamidele", initials: "EB", id: "SL-01024", role: "Treasurer", unit: "Grace Community Branch", status: "Active", tone: "rose" },
];

export const activities = [
  { title: "New member registered", detail: "Grace Oluwaseun added Esther Adeyemi", time: "12 minutes ago", type: "person" },
  { title: "October return submitted", detail: "Grace Community Branch · ₦1,240,000", time: "48 minutes ago", type: "finance" },
  { title: "Transfer approved", detail: "Pastor Daniel Chukwu to Grace Community Branch", time: "2 hours ago", type: "transfer" },
  { title: "Event scheduled", detail: "Annual Workers' Retreat · 18 Dec", time: "Yesterday", type: "event" },
];

export const events = [
  { day: "12", month: "DEC", name: "Council Meeting", meta: "10:00 AM · Main Auditorium", color: "green" },
  { day: "18", month: "DEC", name: "Annual Workers' Retreat", meta: "8:30 AM · Camp Ground", color: "amber" },
  { day: "22", month: "DEC", name: "End-of-year Thanksgiving", meta: "9:00 AM · All branches", color: "blue" },
];

export const workspaces: WorkspaceIdentity[] = [
  { name: "Central Main Branch", level: "Headquarters", code: "SL-HQ-1074", role: "Main branch administrator", administrator: "Samuel Iju", email: "headquarters@scribelog.demo" },
  { name: "Grace Community Branch", level: "Branch", code: "SL-BR-2048", role: "Branch administrator", administrator: "Grace Oluwaseun", email: "branch@scribelog.demo" },
];

export function navigationFor(context: WorkspaceIdentity, connected = false) {
  const scope = context.scope;
  const hidden = new Set(scope === "individual"
    ? ["Organisation", "People", "Staff & roles", "Ministry plan", "Attendance", "Finance", "Assets", "Meetings", "Sanctions", "Reports & returns", "Activity audit"]
    : scope === "congregation" ? ["Sanctions", "Activity audit"] : []);
  if (connected && context.role === "viewer") hidden.add("Activity audit");
  return navigation.map((group) => ({
    ...group,
    items: group.items.filter((item) => !hidden.has(item.label)),
  })).filter((group) => group.items.length > 0);
}

export function workspaceForLevel(level: WorkspaceLevel) {
  return workspaces.find((workspace) => workspace.level === level) ?? workspaces[0];
}

export function levelSlug(level: WorkspaceLevel) {
  return level.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function parseWorkspaceLevel(value: string | undefined): WorkspaceLevel | null {
  const slug = value?.toLowerCase();
  const alias = slug === "field" ? "headquarters" : slug && ["area", "district", "assembly"].includes(slug) ? "branch" : slug;
  const match = workspaces.find((workspace) => levelSlug(workspace.level) === alias);
  return match?.level ?? null;
}
