import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { branchFeatureLabels, readBranchSettings, updateBranchSetting, type BranchConfiguration, type BranchFeature } from "@/lib/branch-settings";
import type { WorkspaceIdentity } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { PillSelect } from "./ui/pill-select";
import { Sheet, SheetCardTrigger, SheetContent } from "./ui/sheet";

const features = Object.keys(branchFeatureLabels) as BranchFeature[];

export function BranchSettings({ workspace, branches }: { workspace: WorkspaceIdentity; branches: WorkspaceIdentity[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedCode, setSelectedCode] = useState(workspace.code);
  const selected = branches.find(({ code }) => code === selectedCode) ?? workspace;
  const names = new Map(branches.map(({ code, name }) => [code, name]));
  const options = [workspace, ...branches].map(({ code, name, level, parentCode }) => {
    const parentName = parentCode ? names.get(parentCode) : undefined;
    return { value: code, label: [name, workspaceLevelLabel(level), parentName].filter(Boolean).join(" · ") };
  });

  return <Sheet open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}>
    <SheetCardTrigger label="Branch settings" icon={SlidersHorizontal} />
    <SheetContent title="Branch settings" description={`Choose which workflows are available in ${selected.name}.`} closeDisabled={saving}>
      {open && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
        {branches.length > 0 && <PillSelect label="Branch" value={selected.code} onValueChange={setSelectedCode}
          options={options} disabled={saving} className="mb-4" />}
        <BranchFeatures key={selected.code} workspaceCode={selected.code} saving={saving} onSaving={setSaving} />
      </div>}
    </SheetContent>
  </Sheet>;
}

function BranchFeatures({ workspaceCode, saving, onSaving }: { workspaceCode: string; saving: boolean; onSaving: (saving: boolean) => void }) {
  const [settings, setSettings] = useState<BranchConfiguration>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    void readBranchSettings(workspaceCode).then(
      (result) => { if (current) setSettings(result); },
      (failure: Error) => { if (current) setError(failure.message || "Couldn’t load branch settings."); },
    );
    return () => { current = false; };
  }, [workspaceCode, retry]);

  async function toggle(feature: BranchFeature) {
    if (!settings?.canEdit || saving) return;
    onSaving(true);
    const enabled = !settings.features[feature];
    try {
      setSettings(await updateBranchSetting(workspaceCode, feature, enabled));
      toast.success(`${branchFeatureLabels[feature]} turned ${enabled ? "on" : "off"}.`);
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Couldn’t save branch settings.");
    } finally {
      onSaving(false);
    }
  }

  return <>
    {error && <div className="space-y-3">
      <p role="alert" className="text-sm text-red-700">{error}</p>
      <Button variant="outline" onClick={() => { setError(""); setRetry((value) => value + 1); }}>Try again</Button>
    </div>}
    {!settings && !error && <p role="status" className="text-sm text-[#65736b]">Loading branch settings…</p>}
    {settings && <ul className="divide-y divide-[#e3e9e5]" aria-busy={saving}>
      {features.map((feature) => {
        const enabled = settings.features[feature];
        return <li key={feature} className="flex min-h-16 items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#24352c]">{branchFeatureLabels[feature]}</span>
          <button type="button" role="switch" aria-label={branchFeatureLabels[feature]} aria-checked={enabled} disabled={!settings.canEdit || saving}
            onClick={() => void toggle(feature)}
            className="grid min-h-10 shrink-0 grid-cols-2 items-center gap-0.5 rounded-full border border-[#d7e2db] bg-[#f4f8f5] p-0.5 text-xs font-semibold text-[#52635a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] disabled:cursor-default">
            <span aria-hidden className={cn("rounded-full px-3 py-1.5", !enabled && "bg-[#dde5df] text-[#24352c]")}>Off</span>
            <span aria-hidden className={cn("rounded-full px-3 py-1.5", enabled && "bg-[var(--brand)] text-white")}>On</span>
          </button>
        </li>;
      })}
    </ul>}
  </>;
}
