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
  UserRoundCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type WorkspaceLevel = "Field" | "Area" | "District" | "Assembly";

export interface WorkspaceIdentity {
  name: string;
  level: WorkspaceLevel;
  code: string;
  role: string;
  administrator: string;
  email: string;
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
  { label: "Workspace", items: [{ label: "Overview", icon: LayoutDashboard }] },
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
  { name: "Michael A. Osei", initials: "MO", id: "SL-00412", role: "Area Pastor", unit: "Akure Area", status: "Active", tone: "amber" },
  { name: "Grace Oluwaseun", initials: "GO", id: "SL-00684", role: "Administrator", unit: "Field HQ", status: "Active", tone: "teal" },
  { name: "Daniel Chukwu", initials: "DC", id: "SL-00891", role: "District Pastor", unit: "Owo District", status: "On leave", tone: "blue" },
  { name: "Esther Bamidele", initials: "EB", id: "SL-01024", role: "Treasurer", unit: "Ilesha Area", status: "Active", tone: "rose" },
];

export const activities = [
  { title: "New member registered", detail: "Grace Oluwaseun added Esther Adeyemi", time: "12 minutes ago", type: "person" },
  { title: "October return submitted", detail: "Akure Area · ₦1,240,000", time: "48 minutes ago", type: "finance" },
  { title: "Transfer approved", detail: "Pastor Daniel Chukwu to Owo District", time: "2 hours ago", type: "transfer" },
  { title: "Event scheduled", detail: "Annual Workers' Retreat · 18 Dec", time: "Yesterday", type: "event" },
];

export const events = [
  { day: "12", month: "DEC", name: "Field Council Meeting", meta: "10:00 AM · Main Auditorium", color: "green" },
  { day: "18", month: "DEC", name: "Annual Workers' Retreat", meta: "8:30 AM · Camp Ground", color: "amber" },
  { day: "22", month: "DEC", name: "End-of-year Thanksgiving", meta: "9:00 AM · All Assemblies", color: "blue" },
];

export const workspaces: WorkspaceIdentity[] = [
  { name: "Ondo Field", level: "Field", code: "FAC-OD-1074", role: "Field administrator", administrator: "Samuel Iju", email: "field@scribelog.demo" },
  { name: "Akure Area", level: "Area", code: "FAC-AK-2048", role: "Area administrator", administrator: "Grace Oluwaseun", email: "area@scribelog.demo" },
  { name: "Owo District", level: "District", code: "FAC-OW-3412", role: "District administrator", administrator: "Daniel Chukwu", email: "district@scribelog.demo" },
  { name: "Victory Assembly", level: "Assembly", code: "FAC-VA-4821", role: "Assembly secretary", administrator: "Esther Bamidele", email: "assembly@scribelog.demo" },
];

const navigationByLevel: Record<WorkspaceLevel, string[]> = {
  Field: ["Overview", "Organisation", "People", "Staff & roles", "Ministry plan", "Attendance", "Finance", "Assets", "Meetings", "Events", "Record book", "Documents", "Sanctions", "Reports & returns", "Activity audit"],
  Area: ["Overview", "Organisation", "People", "Staff & roles", "Ministry plan", "Attendance", "Finance", "Assets", "Meetings", "Events", "Record book", "Documents", "Sanctions", "Reports & returns", "Activity audit"],
  District: ["Overview", "Organisation", "People", "Staff & roles", "Ministry plan", "Attendance", "Finance", "Assets", "Meetings", "Events", "Record book", "Documents", "Sanctions", "Reports & returns", "Activity audit"],
  Assembly: ["Overview", "Organisation", "People", "Staff & roles", "Ministry plan", "Attendance", "Finance", "Assets", "Meetings", "Events", "Record book", "Documents", "Sanctions", "Reports & returns", "Activity audit"],
};

export function navigationFor(level: WorkspaceLevel) {
  const allowed = new Set(navigationByLevel[level]);
  return navigation.map((group) => ({ ...group, items: group.items.filter((item) => allowed.has(item.label)) })).filter((group) => group.items.length);
}

export function workspaceForLevel(level: WorkspaceLevel) {
  return workspaces.find((workspace) => workspace.level === level) ?? workspaces[0];
}

export function levelSlug(level: WorkspaceLevel) {
  return level.toLowerCase();
}

export function parseWorkspaceLevel(value: string | undefined): WorkspaceLevel | null {
  const match = workspaces.find((workspace) => workspace.level.toLowerCase() === value?.toLowerCase());
  return match?.level ?? null;
}
