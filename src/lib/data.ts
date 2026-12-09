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

export const workspaces: Array<{ name: string; level: WorkspaceLevel; code: string }> = [
  { name: "Ondo Field", level: "Field", code: "FAC-OD-1074" },
  { name: "Akure Area", level: "Area", code: "FAC-AK-2048" },
  { name: "Owo District", level: "District", code: "FAC-OW-3412" },
  { name: "Victory Assembly", level: "Assembly", code: "FAC-VA-4821" },
];
