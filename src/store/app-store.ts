import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { WorkspaceLevel } from "@/lib/data";
import { seedAuditEntries, seedModuleRecords, type AuditEntry, type ModuleRecord } from "@/lib/workflows";
import { syncModuleRecord, syncRecordStatus } from "@/lib/supabase";

export type Accent = "forest" | "indigo" | "terracotta" | "plum";

interface AppState {
  activePage: string;
  accent: Accent;
  workspace: { name: string; level: WorkspaceLevel; code: string };
  sidebarOpen: boolean;
  moduleRecords: ModuleRecord[];
  auditEntries: AuditEntry[];
  setActivePage: (page: string) => void;
  setAccent: (accent: Accent) => void;
  setWorkspace: (workspace: AppState["workspace"]) => void;
  setSidebarOpen: (open: boolean) => void;
  addModuleRecord: (record: Omit<ModuleRecord, "id" | "reference" | "createdAt">) => ModuleRecord;
  updateRecordStatus: (id: string, status: ModuleRecord["status"]) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activePage: "Overview",
      accent: "forest",
      workspace: { name: "Ondo Field", level: "Field", code: "FAC-OD-1074" },
      sidebarOpen: false,
      moduleRecords: seedModuleRecords,
      auditEntries: seedAuditEntries,
      setActivePage: (activePage) => set({ activePage, sidebarOpen: false }),
      setAccent: (accent) => set({ accent }),
      setWorkspace: (workspace) => set({ workspace }),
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
            actor: "Samuel Iju",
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
            actor: "Samuel Iju",
            page: target.page,
            detail: `${target.title} · ${target.reference}`,
            occurredAt: now,
          }, ...state.auditEntries],
        };
        });
        void syncRecordStatus(id, status);
      },
    }),
    { name: "scribe-log-preferences", partialize: ({ activePage, accent, workspace, moduleRecords, auditEntries }) => ({ activePage, accent, workspace, moduleRecords, auditEntries }) },
  ),
);
