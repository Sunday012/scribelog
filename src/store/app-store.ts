import { create } from "zustand";
import { persist } from "zustand/middleware";
import { workspaces, type WorkspaceIdentity } from "@/lib/data";
import { seedAuditEntries, seedModuleRecords, type AuditEntry, type ModuleRecord } from "@/lib/workflows";
import { syncModuleRecord, syncRecordStatus } from "@/lib/supabase";

export type Accent = "forest" | "indigo" | "terracotta" | "plum";

interface AppState {
  activePage: string;
  accent: Accent;
  workspace: WorkspaceIdentity;
  authSession: {
    userId: string;
    email: string;
    administrator: string;
    role: string;
    workspaces: WorkspaceIdentity[];
  } | null;
  sidebarOpen: boolean;
  moduleRecords: ModuleRecord[];
  auditEntries: AuditEntry[];
  setActivePage: (page: string) => void;
  setAccent: (accent: Accent) => void;
  setWorkspace: (workspace: AppState["workspace"]) => void;
  signIn: (session: NonNullable<AppState["authSession"]>, workspace: WorkspaceIdentity) => void;
  signOut: () => void;
  setSidebarOpen: (open: boolean) => void;
  addModuleRecord: (record: Omit<ModuleRecord, "id" | "reference" | "createdAt">) => ModuleRecord;
  updateRecordStatus: (id: string, status: ModuleRecord["status"]) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activePage: "Overview",
      accent: "forest",
      workspace: workspaces[0],
      authSession: null,
      sidebarOpen: false,
      moduleRecords: seedModuleRecords,
      auditEntries: seedAuditEntries,
      setActivePage: (activePage) => set({ activePage, sidebarOpen: false }),
      setAccent: (accent) => set({ accent }),
      setWorkspace: (workspace) => set({ workspace }),
      signIn: (authSession, workspace) => set({ authSession, workspace, activePage: "Overview" }),
      signOut: () => set({ authSession: null, workspace: workspaces[0], activePage: "Overview" }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      addModuleRecord: (record) => {
        const sequence = Date.now().toString().slice(-6);
        const created: ModuleRecord = {
          ...record,
          id: `record-${sequence}`,
          reference: `${record.page.slice(0, 3).toUpperCase()}-${sequence}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          moduleRecords: [created, ...state.moduleRecords],
          auditEntries: [{
            id: `audit-${sequence}`,
            action: `Created ${record.workflow.replaceAll("-", " ")}`,
            actor: get().authSession?.administrator ?? "Workspace administrator",
            page: record.page,
            detail: `${record.title} · ${created.reference}`,
            occurredAt: created.createdAt,
          }, ...state.auditEntries],
        }));
        void syncModuleRecord(created, get().workspace.code);
        return created;
      },
      updateRecordStatus: (id, status) => {
        set((state) => {
        const target = state.moduleRecords.find((record) => record.id === id);
        if (!target) return state;
        const now = new Date().toISOString();
        return {
          moduleRecords: state.moduleRecords.map((record) => record.id === id ? { ...record, status } : record),
          auditEntries: [{
            id: `audit-${Date.now().toString().slice(-6)}`,
            action: `Marked record ${status.toLowerCase()}`,
            actor: get().authSession?.administrator ?? "Workspace administrator",
            page: target.page,
            detail: `${target.title} · ${target.reference}`,
            occurredAt: now,
          }, ...state.auditEntries],
        };
        });
        void syncRecordStatus(id, status);
      },
    }),
    { name: "scribe-log-preferences", partialize: ({ activePage, accent, workspace, authSession, moduleRecords, auditEntries }) => ({ activePage, accent, workspace, authSession, moduleRecords, auditEntries }) },
  ),
);
