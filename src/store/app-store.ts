import { appointmentPersonId } from "@/lib/staff-roster";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultHierarchyLevels, workspaces, type HierarchyLevel, type WorkspaceIdentity } from "@/lib/data";
import { seedAuditEntries, seedModuleRecords, type AuditEntry, type ModuleRecord } from "@/lib/workflows";
import { syncModuleRecord, syncRecordStatus } from "@/lib/supabase";
import { connectedWorkspaceEnabled } from "@/lib/connected-workspace";
import type { ChurchProfile } from "@/lib/church-profile";

export type Accent = "forest" | "indigo" | "terracotta" | "plum";

interface AppState {
  activePage: string;
  accent: Accent;
  workspace: WorkspaceIdentity;
  authSession: {
    userId: string;
    provider?: "connected";
    email: string;
    administrator: string;
    role: string;
    workspaces: WorkspaceIdentity[];
  } | null;
  sidebarOpen: boolean;
  moduleRecords: ModuleRecord[];
  auditEntries: AuditEntry[];
  hierarchyLevels: HierarchyLevel[];
  workspaceHierarchies: Record<string, HierarchyLevel[]>;
  previewChurchProfiles: Record<string, ChurchProfile>;
  setActivePage: (page: string) => void;
  setAccent: (accent: Accent) => void;
  setWorkspace: (workspace: AppState["workspace"]) => void;
  signIn: (session: NonNullable<AppState["authSession"]>, workspace: WorkspaceIdentity) => void;
  signOut: () => void;
  setSidebarOpen: (open: boolean) => void;
  addModuleRecord: (record: Omit<ModuleRecord, "id" | "reference" | "createdAt">, recordDraft?: { id: string; workspaceCode: string }) => Promise<ModuleRecord>;
  updateStaffAppointment: (record: ModuleRecord, values: { title: string; detail: string }) => Promise<void>;
  updateRecordStatus: (id: string, status: ModuleRecord["status"]) => void;
  setHierarchy: (workspaceCode: string, levels: HierarchyLevel[]) => void;
  setPreviewChurchProfile: (workspaceCode: string, profile: ChurchProfile) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activePage: "Overview",
      accent: "forest",
      workspace: workspaces[0],
      authSession: null,
      sidebarOpen: false,
      moduleRecords: connectedWorkspaceEnabled ? [] : seedModuleRecords,
      auditEntries: connectedWorkspaceEnabled ? [] : seedAuditEntries,
      hierarchyLevels: defaultHierarchyLevels,
      workspaceHierarchies: {},
      previewChurchProfiles: {},
      setPreviewChurchProfile: (workspaceCode, profile) => set((state) => ({
        previewChurchProfiles: { ...state.previewChurchProfiles, [workspaceCode]: profile },
      })),
      setActivePage: (activePage) => set({ activePage, sidebarOpen: false }),
      setAccent: (accent) => set({ accent }),
      setWorkspace: (workspace) => set((state) => ({ workspace, hierarchyLevels: state.workspaceHierarchies[workspace.code] ?? defaultHierarchyLevels })),
      signIn: (authSession, workspace) => set((state) => ({ authSession, workspace, activePage: "Overview", hierarchyLevels: state.workspaceHierarchies[workspace.code] ?? defaultHierarchyLevels })),
      signOut: () => set({ authSession: null, workspace: workspaces[0], activePage: "Overview", hierarchyLevels: defaultHierarchyLevels }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      addModuleRecord: async (record, recordDraft) => {
        if (connectedWorkspaceEnabled) throw new Error("Church records aren’t connected to staging yet.");
        const sequence = Date.now().toString().slice(-6);
        const { workspace, authSession } = get();
        if (recordDraft && recordDraft.workspaceCode !== workspace.code) {
          throw new Error("The workspace changed. Reopen the asset form.");
        }
        const created: ModuleRecord = {
          ...record,
          workspaceCode: workspace.code,
          id: recordDraft?.id ?? crypto.randomUUID(),
          reference: `${record.page.slice(0, 3).toUpperCase()}-${sequence}`,
          createdAt: new Date().toISOString(),
        };
        const needsConfirmedSave = record.page === "Assets" || record.page === "Staff & roles";
        if (record.page === "Organisation" || (needsConfirmedSave && !workspace.code.startsWith("preview-"))) {
          await syncModuleRecord(created, workspace.code, true);
        }
        set((state) => ({
          moduleRecords: [created, ...state.moduleRecords],
          auditEntries: [{
            id: `audit-${sequence}`,
            action: `Created ${record.workflow.replaceAll("-", " ")}`,
            actor: authSession?.administrator ?? "Workspace administrator",
            page: record.page,
            detail: `${record.title} · ${created.reference}`,
            occurredAt: created.createdAt,
          }, ...state.auditEntries],
        }));
        if (record.page !== "Organisation" && !needsConfirmedSave) void syncModuleRecord(created, workspace.code);
        return created;
      },
      updateStaffAppointment: async (record, values) => {
        if (connectedWorkspaceEnabled) throw new Error("Appointments aren’t connected to staging yet.");
        const { workspace } = get();
        const local = workspace.code.startsWith("preview-");
        if (record.workspaceCode !== workspace.code || record.page !== "Staff & roles" || !appointmentPersonId(record)
          || (!local && !["owner", "admin", "editor"].includes(workspace.role))) {
          throw new Error("This appointment cannot be changed in this workspace.");
        }
        const updated = { ...record, ...values };
        if (!local) await syncModuleRecord(updated, workspace.code, true);
        set((state) => ({ moduleRecords: [updated, ...state.moduleRecords.filter((item) => item.id !== updated.id)] }));
      },
      updateRecordStatus: (id, status) => {
        if (connectedWorkspaceEnabled) return;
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
      setHierarchy: (workspaceCode, levels) => set((state) => ({
        workspaceHierarchies: { ...state.workspaceHierarchies, [workspaceCode]: levels },
        ...(state.workspace.code === workspaceCode ? { hierarchyLevels: levels } : {}),
      })),
    }),
    { name: connectedWorkspaceEnabled ? "scribe-log-staging-preferences" : "scribe-log-preferences", partialize: ({ activePage, accent, workspace, authSession, moduleRecords, auditEntries, hierarchyLevels, workspaceHierarchies, previewChurchProfiles }) => ({ activePage, accent, workspace, authSession, moduleRecords, auditEntries, hierarchyLevels, workspaceHierarchies, previewChurchProfiles }) },
  ),
);
