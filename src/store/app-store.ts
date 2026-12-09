import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { WorkspaceLevel } from "@/lib/data";

export type Accent = "forest" | "indigo" | "terracotta" | "plum";

interface AppState {
  activePage: string;
  accent: Accent;
  workspace: { name: string; level: WorkspaceLevel; code: string };
  sidebarOpen: boolean;
  setActivePage: (page: string) => void;
  setAccent: (accent: Accent) => void;
  setWorkspace: (workspace: AppState["workspace"]) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activePage: "Overview",
      accent: "forest",
      workspace: { name: "Ondo Field", level: "Field", code: "FAC-OD-1074" },
      sidebarOpen: false,
      setActivePage: (activePage) => set({ activePage, sidebarOpen: false }),
      setAccent: (accent) => set({ accent }),
      setWorkspace: (workspace) => set({ workspace }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    }),
    { name: "scribe-log-preferences", partialize: ({ activePage, accent, workspace }) => ({ activePage, accent, workspace }) },
  ),
);
