import type { HierarchyLevel } from "./data";

export const mainBranchLabel = "Main branch";

export function workspaceLevelLabel(level: string) {
  return /^headquarters?$/i.test(level.trim()) ? mainBranchLabel : level;
}

export function hierarchyLevelForDisplay(level: HierarchyLevel): HierarchyLevel {
  if (level.id !== "headquarters") return level;
  const name = workspaceLevelLabel(level.name);
  return name === level.name ? level : { ...level, name };
}

export function recordFieldLabel(label: string) {
  return label === "HQ Address" ? "Main branch address" : label;
}
