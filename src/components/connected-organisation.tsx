import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Building2, ChevronRight, Network, Plus, Trash2 } from "lucide-react";
import type { WorkspaceIdentity } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { invitationApi, invitationWorkspaces } from "@/lib/invitation-api";
import { useAppStore } from "@/store/app-store";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "./ui/sheet";
import { ChurchSummary, GeneralInformation } from "./workspace-church-profile";

type Level = { id: string; name: string };
type Unit = { id: string; name: string; tier: string; parent_id: string };
type Structure = { levels: Level[]; units: Unit[]; truncated: boolean; canEditLevels: boolean; canCreateUnit: boolean; parentLevelIndex: number };

const inputClass = "w-full rounded-xl border border-[#dfe6e1] bg-white px-3 py-2.5 text-sm text-[#213229] focus:outline-[var(--brand)]";
const rowClass = "panel flex w-full items-center gap-3 px-4 py-3 text-left sm:px-5";
const iconClass = "grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]";
const errorText = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export function ConnectedOrganisation({ workspace }: { workspace: WorkspaceIdentity }) {
  const [screen, setScreen] = useState<"profile" | "units" | null>(null);
  const [structure, setStructure] = useState<Structure | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const root = !workspace.parentCode;
  const endpoint = `/api/workspaces/${encodeURIComponent(workspace.code)}/organisation`;

  useEffect(() => {
    let active = true;
    setLoadError("");
    invitationApi<Structure>(endpoint).then((data) => {
      if (active) setStructure(data);
    }).catch(() => {
      if (active) { setStructure(null); setLoadError("Couldn’t load the church structure."); }
    });
    return () => { active = false; };
  }, [endpoint, version]);

  async function save(levels: Level[]) {
    const updated = await invitationApi<{ levels: Level[] }>(`${endpoint}/levels`, { method: "POST", body: { levels } });
    setStructure((current) => current && { ...current, levels: updated.levels,
      canCreateUnit: current.parentLevelIndex < updated.levels.length - 1 });
    setVersion((value) => value + 1);
    setNotice("Structure saved.");
    void refreshMemberships();
  }

  async function refreshMemberships() {
    const { authSession } = useAppStore.getState();
    if (authSession?.provider !== "connected") return;
    try {
      const workspaces = await invitationWorkspaces({ id: authSession.userId, name: authSession.administrator, email: authSession.email });
      const current = useAppStore.getState();
      if (current.authSession?.userId === authSession.userId) {
        const selected = workspaces.find(({ code }) => code === current.workspace.code);
        if (selected) useAppStore.setState({
          authSession: { ...current.authSession, workspaces, role: selected.role }, workspace: selected,
        });
      }
    } catch {
      // The record has already been saved. The switcher refreshes on next load.
    }
  }

  async function create(name: string, levelId: string) {
    const { unit } = await invitationApi<{ unit: Unit }>(`${endpoint}/units`, { method: "POST", body: { name, levelId } });
    setAdding(false);
    setNotice(`${unit.name} was created.`);
    setVersion((value) => value + 1);
    void refreshMemberships();
  }

  const profileLabel = root ? "Main branch profile" : "Branch profile";
  return <div className="space-y-6">
    {screen && <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline"
      onClick={() => { setScreen(null); setNotice(""); }}>
      <ArrowLeft aria-hidden className="size-4" />Back to Church organisation
    </button>}
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]"><span aria-hidden className="h-px w-5 bg-[var(--brand)]" />{workspaceLevelLabel(workspace.level)} workspace</p>
        <h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">{screen === "profile" ? profileLabel : screen === "units" ? "Church units" : "Church organisation"}</h2>
        <p className="mt-1.5 text-sm text-[#65736b]">{screen === "profile" ? "General and location information." : screen === "units" ? "Manage the church units below this workspace." : "Define your church structure and manage church units."}</p>
      </div>
      {screen === "units" && structure?.canCreateUnit && !loadError && <Button onClick={() => { setNotice(""); setAdding(true); }}><Plus aria-hidden className="size-4" />Add church unit</Button>}
    </header>
    {!screen && <section aria-label="Organisation categories" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {([
        { id: "profile", label: profileLabel, description: "General and location information", Icon: Building2 },
        { id: "units", label: "Church units", description: "Create units using your own hierarchy", Icon: Network },
      ] as const).map(({ id, label, description, Icon }) => <button type="button" key={id} onClick={() => setScreen(id)}
        className="panel flex min-h-32 flex-col gap-3 p-4 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]">
        <span aria-hidden className={iconClass}><Icon className="size-4" /></span>
        <span className="flex w-full items-end justify-between gap-2">
          <span><span className="block text-sm font-semibold text-[#24352c]">{label}</span><span className="mt-1 block text-xs leading-4 text-[#65736b]">{description}</span></span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--brand)]" />
        </span>
      </button>)}
    </section>}
    {screen === "profile" && <div className="space-y-2"><ChurchSummary workspace={workspace} /><GeneralInformation workspace={workspace} /></div>}
    {screen === "units" && <div className="space-y-2">
      {!!loadError ? <div role="alert" className={rowClass}><p className="flex-1 text-sm">{loadError}</p><Button variant="outline" onClick={() => setVersion((value) => value + 1)}>Retry</Button></div>
        : !structure ? <p role="status" className={rowClass}>Loading church structure…</p>
        : <>
          <StructureDesigner levels={structure.levels} canEdit={structure.canEditLevels} onSave={save} />
          <UnitDirectory workspace={workspace} units={structure.units} truncated={structure.truncated} />
          {adding && <AddUnit workspace={workspace} levels={structure.levels.slice(structure.parentLevelIndex + 1)}
            onClose={() => setAdding(false)} onCreate={create} />}
        </>}
      {notice && <p role="status" className="px-1 text-sm text-[var(--brand)]">{notice}</p>}
    </div>}
  </div>;
}

function UnitDirectory({ workspace, units, truncated }: { workspace: WorkspaceIdentity; units: Unit[]; truncated: boolean }) {
  const [search, setSearch] = useState("");
  const names = new Map(units.map(({ id, name }) => [id, name]));
  names.set(workspace.code, workspace.name);
  const matching = units.filter((unit) => [unit.name, unit.tier, names.get(unit.parent_id)].some((text) => text?.toLowerCase().includes(search.trim().toLowerCase())));
  return <section aria-label="Church unit directory" className="panel overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e9e5] px-4 py-3 sm:px-5">
      <h3 className="text-sm font-semibold text-[#24352c]">Unit directory</h3>
      {units.length > 0 && <input type="search" aria-label="Search church units" placeholder="Search church units…" value={search} onChange={(event) => setSearch(event.target.value)} className={inputClass + " sm:max-w-xs"} />}
    </div>
    {matching.length ? <ul className="divide-y divide-[#e3e9e5]">
      {matching.map((unit) => <li key={unit.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
        <span aria-hidden className={iconClass}><Building2 className="size-4" /></span>
        <div className="min-w-0 break-words"><p className="text-sm font-semibold text-[#24352c]">{unit.name}</p>
          <p className="text-xs text-[#65736b]">{workspaceLevelLabel(unit.tier)}{names.get(unit.parent_id) && ` · Reports to ${names.get(unit.parent_id)}`}</p></div>
      </li>)}
    </ul> : <p className="px-4 py-5 text-sm text-[#65736b] sm:px-5">{units.length ? "No units match this search." : "No church units yet."}</p>}
    {truncated && <p className="border-t border-[#e3e9e5] px-4 py-3 text-xs text-[#65736b] sm:px-5">Showing the first 500 units.</p>}
  </section>;
}

function StructureDesigner({ levels, canEdit, onSave }: { levels: Level[]; canEdit: boolean; onSave: (draft: Level[]) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Level[]>(levels);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const path = levels.map((level) => level.name).join(" → ");
  const contents = <>
    <span aria-hidden className={iconClass}><Network className="size-4" /></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#24352c]">{canEdit ? "Manage structure" : "Church structure"}</span>
      <span className="block truncate text-xs text-[#65736b]" title={path}>{path}</span></span>
  </>;
  if (!canEdit) return <section aria-label="Church structure" className={rowClass}>{contents}</section>;
  const changeOpen = (next: boolean) => {
    if (saving) return;
    if (next) { setDraft(levels); setName(""); setError(""); }
    setOpen(next);
  };
  const move = (index: number, offset: number) => {
    const next = [...draft];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setDraft(next);
  };
  async function save() {
    if (saving) return;
    setError(""); setSaving(true);
    try { await onSave(draft); setOpen(false); }
    catch (failure) { setError(errorText(failure, "Couldn’t save the church structure.")); }
    finally { setSaving(false); }
  }
  return <Sheet open={open} onOpenChange={changeOpen}>
    <SheetTrigger asChild><button type="button" className={rowClass + " transition-colors hover:border-[var(--brand)]!"}>{contents}<ChevronRight aria-hidden className="size-5 shrink-0 text-[var(--brand)]" /></button></SheetTrigger>
    <SheetContent title="Structure designer" closeDisabled={saving}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        <ol className="space-y-2">
          {draft.map((level, index) => <li key={level.id} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#dfe6e1] p-2">
            <input aria-label={`Level ${index + 1} name`} maxLength={60} disabled={saving} value={level.name}
              className="min-w-28 flex-1 rounded-lg px-2 py-1.5 text-sm font-semibold focus:outline-[var(--brand)]"
              onChange={(event) => setDraft(draft.map((item) => item.id === level.id ? { ...item, name: event.target.value } : item))} />
            <Button variant="ghost" size="icon" disabled={saving || index <= 1} onClick={() => move(index, -1)} aria-label={`Move ${level.name} up`}><ArrowUp className="size-4" /></Button>
            <Button variant="ghost" size="icon" disabled={saving || index === 0 || index === draft.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${level.name} down`}><ArrowDown className="size-4" /></Button>
            <Button variant="ghost" size="icon" disabled={saving || index === 0 || draft.length <= 2} onClick={() => setDraft(draft.filter(({ id }) => id !== level.id))} aria-label={`Remove ${level.name}`}><Trash2 className="size-4" /></Button>
          </li>)}
        </ol>
        <form className="flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          if (name.trim().length >= 2 && draft.length < 12) { setDraft([...draft, { id: crypto.randomUUID(), name: name.trim() }]); setName(""); }
        }}>
          <input aria-label="New hierarchy level" maxLength={60} disabled={saving || draft.length >= 12} value={name} placeholder="e.g. Diocese or Parish"
            onChange={(event) => setName(event.target.value)} className={inputClass + " min-w-32 flex-1"} />
          <Button type="submit" variant="outline" disabled={saving || name.trim().length < 2 || draft.length >= 12}><Plus aria-hidden className="size-4" />Add level</Button>
        </form>
        {error && <p role="alert" className="text-sm text-[#9b3f31]">{error}</p>}
      </div>
      <footer className="flex shrink-0 justify-end gap-2 border-t border-[#e3e9e5] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        <SheetClose asChild><Button variant="outline" disabled={saving}>Cancel</Button></SheetClose>
        <Button onClick={() => void save()} disabled={saving || JSON.stringify(draft) === JSON.stringify(levels)}>{saving ? "Saving…" : "Save structure"}</Button>
      </footer>
    </SheetContent>
  </Sheet>;
}

function AddUnit({ workspace, levels, onClose, onCreate }: { workspace: WorkspaceIdentity; levels: Level[]; onClose: () => void; onCreate: (name: string, levelId: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [levelId, setLevelId] = useState(levels.length === 1 ? levels[0].id : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !levelId) return;
    setError(""); setSaving(true);
    try { await onCreate(name, levelId); }
    catch (failure) { setError(errorText(failure, "Couldn’t create this church unit.")); }
    finally { setSaving(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent>
      <DialogHeader title="Add church unit" description={`This unit will report to ${workspace.name}.`} />
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <label className="block space-y-1 text-sm font-semibold">Unit name<input required minLength={2} maxLength={100} value={name} disabled={saving} onChange={(event) => setName(event.target.value)} className={inputClass} /></label>
        <label className="block space-y-1 text-sm font-semibold">Structure level<select required value={levelId} disabled={saving} onChange={(event) => setLevelId(event.target.value)} className={inputClass}>
          <option value="">Choose a level</option>{levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
        </select></label>
        {error && <p role="alert" className="text-sm text-[#9b3f31]">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button disabled={saving || !levelId}>{saving ? "Creating…" : "Create unit"}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
