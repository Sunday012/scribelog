import { toast } from "sonner";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Copy, Network, Plus, UserPlus } from "lucide-react";
import { defaultHierarchyLevels, isRootWorkspace, type HierarchyLevel, type WorkspaceIdentity } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { invitationApi } from "@/lib/invitation-api";
import { getAuthenticatedWorkspaces, supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/app-store";
import { InvitationHistory } from "./invitation-history";
import { BranchSettings } from "./branch-settings";
import { GeneralInformation } from "./workspace-church-profile";
import { Button } from "./ui/button";
import { PillSelect } from "./ui/pill-select";
import { Sheet, SheetCardTrigger, SheetContent } from "./ui/sheet";

type EmailStatus = "sent" | "unconfirmed";
type Invitation = { email: string | null; code: string; link: string; workspace: string; emailStatus?: EmailStatus };
const fieldClass = "mt-1.5 block h-11 w-full rounded-full border border-[#dbe3dd] bg-white px-4 text-sm focus-visible:outline-[var(--brand)]";

export function WorkspaceSettings() {
  if (import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true") return <ConnectedWorkspaceSettings />;
  return <LegacyWorkspaceSettings />;
}

function ConnectedWorkspaceSettings() {
  const { authSession, workspace } = useAppStore();
  const memberships = authSession?.provider === "connected" ? authSession.workspaces : [];
  const membership = memberships.find(({ code }) => code === workspace.code);
  const descendants = membership ? workspaceDescendants(membership.code, memberships) : [];
  const branches = membership && isRootWorkspace(membership) && ["owner", "admin"].includes(membership.role)
    ? descendants.filter((item) => ["owner", "admin"].includes(item.role) && item.scope !== "individual" && item.level.toLowerCase() !== "individual")
    : [];
  return <div className="space-y-6">
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17271f]">Workspace settings</h2>
      <p className="mt-1 text-sm text-[#65736b]">Manage settings for {membership?.name ?? "this workspace"}.</p>
    </div>
    {membership
      ? <>
        <GeneralInformation key={`profile:${membership.code}`} workspace={membership} />
        {membership.scope !== "individual" && membership.level.toLowerCase() !== "individual" && <BranchSettings key={`branch:${membership.code}`} workspace={membership} branches={branches} />}
        <ConnectedInvitationPanel key={membership.code} workspace={membership} descendants={descendants} />
      </>
      : <p role="status" className="panel p-5 text-sm text-[#52635a]">Sign in and select a workspace to view its settings.</p>}
  </div>;
}

function workspaceDescendants(workspaceCode: string, memberships: WorkspaceIdentity[]) {
  const children = new Map<string, WorkspaceIdentity[]>();
  for (const item of memberships) {
    if (!item.parentCode) continue;
    const siblings = children.get(item.parentCode) ?? [];
    siblings.push(item);
    children.set(item.parentCode, siblings);
  }
  const visited = new Set([workspaceCode]);
  const pending = [workspaceCode];
  const result: WorkspaceIdentity[] = [];
  for (let index = 0; index < pending.length; index += 1) {
    for (const child of children.get(pending[index]) ?? []) {
      if (visited.has(child.code)) continue;
      visited.add(child.code);
      pending.push(child.code);
      result.push(child);
    }
  }
  return result.sort((left, right) => left.name.localeCompare(right.name));
}

function ConnectedInvitationPanel({ workspace, descendants }: { workspace: WorkspaceIdentity; descendants: WorkspaceIdentity[] }) {
  const targets = [workspace, ...descendants.filter((item) => item.role === "owner" && item.scope !== "individual")];
  const unavailable = workspace.scope === "individual" ? "Invitations are not available in individual workspaces."
    : !["owner", "admin"].includes(workspace.role) ? "Only workspace owners and admins can manage invitations for this tier."
    : undefined;
  const setupOnly = workspace.role === "admin";
  const inviteTargets = setupOnly ? [workspace] : targets;
  return <InvitationSettings key={`${workspace.code}:${workspace.role}`} connected allowChurchSetup setupOnly={setupOnly}
    lockToWorkspace={inviteTargets.length === 1} initialWorkspace={workspace.code} targets={inviteTargets} tiers={[]} preview={false}
    unavailable={unavailable} />;
}

function LegacyWorkspaceSettings() {
  const { authSession, workspace, hierarchyLevels, setActivePage } = useAppStore();
  const preview = !supabase || workspace.code.startsWith("preview-");
  const [levels, setLevels] = useState<HierarchyLevel[] | null>(preview ? hierarchyLevels : null);
  const [loadError, setLoadError] = useState("");
  const canCreate = ["owner", "admin"].includes(workspace.role) && workspace.scope !== "individual";
  const children = (authSession?.workspaces ?? []).filter((item) => item.parentCode === workspace.code);
  const targets = [workspace, ...children].filter((item) => item.role === "owner");

  useEffect(() => {
    if (preview || !supabase) return;
    let current = true;
    void supabase.rpc("workspace_structure", { p_workspace: workspace.code }).then(({ data, error }) => {
      if (!current) return;
      if (error) setLoadError("The workspace structure is unavailable. Check that the latest database migration is applied.");
      else setLevels(Array.isArray(data) ? data : defaultHierarchyLevels);
    });
    return () => { current = false; };
  }, [preview, workspace.code]);

  const parentIndex = isRootWorkspace(workspace) ? 0 : (levels ?? []).findIndex((level) =>
    workspace.hierarchyLevelId ? level.id === workspace.hierarchyLevelId : level.name.toLowerCase() === workspace.level.toLowerCase());
  const childLevels = levels && parentIndex >= 0 ? levels.slice(parentIndex + 1) : [];
  if (canCreate && parentIndex > 0 && levels && parentIndex === levels.length - 1) {
    childLevels.push({ id: "__individual", name: "Individual", description: "Personal workspace" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#17271f]">Workspace settings</h2>
        <p className="mt-1 text-sm text-[#65736b]">Manage the units and invitations for {workspace.name}.</p>
      </div>
      {(preview || loadError) && <p role="status" className="rounded-xl border border-[#dfe6e1] bg-white p-4 text-sm text-[#52635a]">{loadError || "You’re in a preview workspace. Sign in to a connected church workspace to create units and invitation codes."}</p>}
      {workspace.scope !== "individual" && <section className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-semibold"><Network className="size-4 text-[var(--brand)]" />Church structure</h3>
            <p className="mt-1 text-sm text-[#65736b]">{levels?.map(({ name }) => name).join(" → ") || "Configured at the main workspace."}</p>
          </div>
          {isRootWorkspace(workspace) && <Button variant="outline" onClick={() => setActivePage("Organisation")}>Manage hierarchy</Button>}
        </div>
        {children.length > 0 && <ul aria-label="Child workspaces" className="divide-y divide-[#e7ece8] rounded-lg border border-[#e7ece8]">
          {children.map((item) => <li key={item.code} className="flex items-center gap-3 px-3 py-2">
            <Building2 aria-hidden className="size-4 shrink-0 text-[var(--brand)]" />
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="text-xs text-[#65736b]">{item.level}</span></span>
            <Button variant="ghost" onClick={() => { useAppStore.getState().setWorkspace(item); setActivePage("Overview"); }}>Open</Button>
          </li>)}
        </ul>}
        {canCreate && childLevels.length > 0 && !preview && <CreateUnitForm levels={childLevels} parentCode={workspace.code} />}
      </section>}
      <InvitationSettings key={workspace.code} targets={preview ? [workspace] : targets}
        tiers={[workspace.level, ...childLevels.map(({ name }) => name)]} preview={preview}
        unavailable={workspace.scope === "individual" ? "Invitations are not available in individual workspaces."
          : !preview && targets.length === 0 ? "Only workspace owners can manage invitations here." : undefined} />
    </div>
  );
}

function InvitationSettings({ unavailable, ...props }: Omit<InviteFormProps, "onCreated" | "onBusyChange"> & { unavailable?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState({ version: 0, workspace: props.initialWorkspace ?? "" });

  return <Sheet open={open} onOpenChange={(next) => { if (!busy) setOpen(next); }}>
    <SheetCardTrigger label="Invite someone" icon={UserPlus} />
    <SheetContent title="Invite someone" closeDisabled={busy} className="max-w-2xl">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#f5f7f5] p-4 sm:p-6">
        {unavailable ? <p className="panel p-5 text-sm text-[#65736b]">{unavailable}</p> : <>
          <InviteForm {...props} onBusyChange={setBusy}
            onCreated={(workspace) => setHistory(({ version }) => ({ version: version + 1, workspace }))} />
          {!props.preview && <InvitationHistory key={history.version} connected={props.connected}
            targets={props.targets} initialWorkspace={history.workspace} />}
        </>}
        {!props.connected && <a href="/workspace-invitations" className="inline-block text-sm font-semibold text-[var(--brand)] underline">Open connected workspace invitations</a>}
      </div>
    </SheetContent>
  </Sheet>;
}

function CreateUnitForm({ levels, parentCode }: { levels: HierarchyLevel[]; parentCode: string }) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("create_tier_workspace", { p_parent: parentCode, p_level: level, p_name: name.trim() });
      if (error) throw new Error(error.message);
      const memberships = await getAuthenticatedWorkspaces();
      if (memberships.error) throw new Error("The workspace was created. Sign in again to refresh the workspace list.");
      useAppStore.setState((state) => ({
        authSession: state.authSession ? { ...state.authSession, workspaces: memberships.workspaces } : null,
      }));
      toast.success("Church unit created.", { description: name.trim() });
      setName("");
      setLevel("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create this workspace.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="grid gap-4 border-t border-[#e7ece8] pt-4 sm:grid-cols-2 lg:gap-x-6">
    <label className="text-sm font-medium">Unit name<input className={fieldClass} required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <PillSelect label="Tier" required disabled={busy} value={level} onValueChange={setLevel}
      placeholder="Choose a tier" options={levels.map(({ id, name }) => ({ value: id, label: name }))} />
    <Button type="submit" disabled={busy} className="w-fit"><Plus className="size-4" />{busy ? "Creating…" : "Create unit workspace"}</Button>
  </form>;
}

type InviteFormProps = {
  targets: WorkspaceIdentity[];
  tiers: string[];
  preview: boolean;
  onCreated: (workspace: string) => void;
  onBusyChange?: (busy: boolean) => void;
  connected?: boolean;
  lockToWorkspace?: boolean;
  allowChurchSetup?: boolean;
  setupOnly?: boolean;
  initialWorkspace?: string;
};

export function InviteForm({ targets, tiers, preview, onCreated, onBusyChange, connected = false, lockToWorkspace = false, allowChurchSetup = false, setupOnly = false, initialWorkspace }: InviteFormProps) {
  const [method, setMethod] = useState("email");
  const codeOnly = method === "code";
  const initialTarget = targets.find(({ code }) => code === initialWorkspace);
  const [tier, setTier] = useState(initialTarget ? workspaceLevelLabel(initialTarget.level) : "");
  const [target, setTarget] = useState(initialWorkspace ?? "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(setupOnly ? "admin" : "viewer");
  const [setupLevelId, setSetupLevelId] = useState("");
  const [childLevels, setChildLevels] = useState<HierarchyLevel[]>();
  const [structureError, setStructureError] = useState("");
  const [adminTarget, setAdminTarget] = useState("existing");
  const churchSetup = setupOnly || (allowChurchSetup && role === "admin" && adminTarget === "new");
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<Invitation | null>(null);
  const tierOptions = [...new Set([...tiers, ...targets.map(({ level }) => level)].map(workspaceLevelLabel))];
  const matchingTargets = targets.filter(({ level }) => workspaceLevelLabel(level) === tier);
  const selectedTarget = lockToWorkspace ? (targets.length === 1 ? targets[0] : undefined) : matchingTargets.find(({ code }) => code === target);
  const allowTierSelection = selectedTarget?.role === "owner";
  const hasSetupTier = childLevels?.some(({ id }) => id === setupLevelId);

  const selectedCode = selectedTarget?.code;
  useEffect(() => {
    setSetupLevelId("");
    setChildLevels(undefined);
    setStructureError("");
    if (!churchSetup || !selectedCode) return;
    let active = true;
    void invitationApi<{ levels: HierarchyLevel[]; parentLevelIndex: number }>(`/api/workspaces/${encodeURIComponent(selectedCode)}/organisation`)
      .then(({ levels, parentLevelIndex }) => {
        if (!active) return;
        const available = parentLevelIndex < 0 ? [] : levels.slice(parentLevelIndex + 1, allowTierSelection ? undefined : parentLevelIndex + 2);
        setChildLevels(available);
        setSetupLevelId(available.length === 1 ? available[0].id : "");
      }).catch((failure) => {
        if (active) setStructureError(failure instanceof Error ? failure.message : "Couldn’t load church tiers.");
      });
    return () => { active = false; };
  }, [churchSetup, selectedCode, allowTierSelection]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || busy || !selectedTarget || (churchSetup && !hasSetupTier)) return;
    setBusy(true);
    onBusyChange?.(true);
    setInvite(null);
    try {
      const recipient = codeOnly ? null : email.trim().toLowerCase();
      let code: unknown;
      let setupTier: string | undefined;
      let emailStatus: EmailStatus | undefined;
      if (connected) {
        const result = await invitationApi<{ code: string; setupTier?: string; emailStatus?: EmailStatus }>(`/api/workspaces/${encodeURIComponent(selectedTarget.code)}/invitations`, {
          method: "POST", body: { email: recipient, role, setupLevelId: churchSetup ? setupLevelId : undefined },
        });
        code = result.code;
        setupTier = result.setupTier;
        emailStatus = result.emailStatus;
      } else {
        if (!supabase) throw new Error("The workspace is not connected.");
        const { data, error } = codeOnly
          ? await supabase.rpc("create_workspace_invitation_code", { p_workspace: selectedTarget.code })
          : await supabase.rpc("create_workspace_invitations", {
            p_workspace: selectedTarget.code, p_invites: [{ email: recipient, role }],
          });
        if (error) throw new Error(error.message);
        code = codeOnly ? data : Array.isArray(data) ? data[0]?.token : null;
      }
      if (typeof code !== "string" || !code) throw new Error("No invite was created.");
      const usePortalLink = connected && import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING !== "true";
      const url = new URL(usePortalLink ? "/workspace-invitations" : "/invite", window.location.origin);
      url.hash = new URLSearchParams({ invitation: code }).toString();
      setInvite({ email: recipient, code, link: url.href, emailStatus, workspace: setupTier ? `a new ${setupTier} church under ${selectedTarget.name}` : selectedTarget.name });
      onCreated(selectedTarget.code);
      if (codeOnly) toast.success("Invitation code generated.");
      else if (emailStatus === "sent") toast.success("Invitation email sent.");
      else toast.warning("Invitation created, but email sending wasn’t confirmed.", { description: "Copy the link to share it privately." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the invitation.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return <section className="panel space-y-4 p-5 sm:p-6">
    <div>
      <h3 className="flex items-center gap-2 font-semibold"><UserPlus className="size-4 text-[var(--brand)]" />{setupOnly ? "Invite a next-tier admin" : "New invitation"}</h3>
      <p className="mt-1 text-sm text-[#65736b]">{setupOnly ? "Invite someone to set up the next tier. You can’t skip levels." : lockToWorkspace ? `Invite people to ${selectedTarget?.name ?? "this workspace"}.` : "Choose a tier, then the workspace they should join."} Each invitation is single use and expires after seven days.</p>
    </div>
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 lg:gap-x-6">
        {!lockToWorkspace && <>
        <PillSelect label={churchSetup ? "Parent tier" : "Tier"} required disabled={busy} value={tier} placeholder="Choose a tier"
          onValueChange={(value) => { setTier(value); setTarget(""); setInvite(null); }}
          options={tierOptions.map((value) => ({ value, label: value }))} />
        <PillSelect label={churchSetup ? "Parent workspace" : "Workspace"} required disabled={busy || !matchingTargets.length} value={selectedTarget?.code ?? ""}
          placeholder={!tier ? "Choose a tier first" : matchingTargets.length ? "Choose a workspace" : "No workspaces available"}
          onValueChange={(value) => { setTarget(value); setInvite(null); }}
          options={matchingTargets.map(({ code, name }) => ({ value: code, label: name }))} />
        {tier && matchingTargets.length === 0 && <p role="status" className="text-sm text-[#65736b] sm:col-span-2">{preview ? "This tier has no units in your preview workspace." : "There are no workspaces you can invite to at this tier. Create a unit workspace first."}</p>}
        </>}
        <PillSelect label="Invitation method" disabled={busy} value={method}
          onValueChange={(value) => { setMethod(value); setInvite(null); }}
          options={[{ value: "email", label: "Email invitation" }, { value: "code", label: "Code only (no recipient email)" }]} />
        {!setupOnly && <PillSelect label="Access" disabled={busy || (codeOnly && !connected)} value={codeOnly && !connected ? "viewer" : role}
          onValueChange={(value) => { setRole(value); setAdminTarget("existing"); setInvite(null); }}
          options={[
            { value: "viewer", label: "Member (view only)" },
            { value: "admin", label: "Admin" },
          ]} />}
        {!setupOnly && allowChurchSetup && role === "admin" && selectedTarget && <PillSelect label="Admin assignment" disabled={busy}
          value={adminTarget} onValueChange={(value) => { setAdminTarget(value); setInvite(null); }}
          options={[
            { value: "existing", label: "Manage the selected workspace" },
            { value: "new", label: "Set up a new church" },
          ]} />}
        {!codeOnly && <label className="text-sm font-medium">Recipient email<input className={fieldClass} type="email" required maxLength={254} value={email} onChange={(event) => { setEmail(event.target.value); setInvite(null); }} /></label>}
        {churchSetup && selectedTarget && <>
          {!!childLevels?.length && <>
            {allowTierSelection ? <PillSelect label="New church tier" required disabled={busy} value={setupLevelId} placeholder="Choose a tier"
              onValueChange={(value) => { setSetupLevelId(value); setInvite(null); }}
              options={childLevels.map(({ id, name }) => ({ value: id, label: name }))} />
              : <p className="text-sm font-semibold sm:col-span-2">Next tier: {childLevels[0].name}</p>}
            <p className="text-sm text-[#65736b] sm:col-span-2">The invited admin will manage the church they create under {selectedTarget.name}.</p>
          </>}
          {!childLevels && !structureError && <p role="status" className="text-sm text-[#65736b] sm:col-span-2">Loading church tiers…</p>}
          {structureError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{structureError}</p>}
          {childLevels?.length === 0 && <p className="text-sm text-[#65736b] sm:col-span-2">There are no tiers below this workspace. You can’t send a setup invitation from here.</p>}
        </>}
        {codeOnly && <p className="text-sm text-[#65736b] sm:col-span-2">Share this single-use code privately. Anyone with the code and a verified account can claim the selected access.</p>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={preview || busy || !selectedTarget || (churchSetup && !hasSetupTier)} className="w-fit">{busy ? (codeOnly ? "Generating…" : "Sending…") : codeOnly ? "Generate code" : "Send invitation"}</Button>
          {preview && <p className="text-sm text-[#65736b]">Invitation codes are available in connected workspaces.</p>}
        </div>
      </fieldset>
    </form>
    {invite && <div className="space-y-3 rounded-lg border border-[#dbe3dd] p-3">
      <p role="status" className="text-sm font-medium">{invite.email
          ? invite.emailStatus === "sent"
            ? `Invitation email sent to ${invite.email}.`
            : "Invitation created, but email sending wasn’t confirmed. You can share the link privately."
          : `Invitation ready for ${invite.workspace}. Copy it before leaving this page.`}</p>
      <label className="block text-sm font-medium">Invitation code<input className={connected ? `${fieldClass} font-mono` : fieldClass} readOnly value={invite.code} onFocus={(event) => event.currentTarget.select()} /></label>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={async () => {
                try { await navigator.clipboard.writeText(invite.code); toast.success("Invitation code copied."); }
          catch { toast.error("Couldn’t copy the code.", { description: "Select the code and copy it manually." }); }
        }}><Copy className="size-4" />Copy code</Button>
        <Button variant="outline" onClick={async () => {
          try { await navigator.clipboard.writeText(invite.link); toast.success("Invitation link copied."); }
          catch { toast.error("Couldn’t copy the link.", { description: "Select and copy the code instead." }); }
        }}><Copy className="size-4" />Copy link</Button>
      </div>
    </div>}
  </section>;
}
