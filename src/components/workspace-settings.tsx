import { useEffect, useState, type FormEvent } from "react";
import { Building2, Copy, Mail, Network, Plus, UserPlus } from "lucide-react";
import { defaultHierarchyLevels, isRootWorkspace, type HierarchyLevel, type WorkspaceIdentity } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { invitationApi } from "@/lib/invitation-api";
import { getAuthenticatedWorkspaces, supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/app-store";
import { InvitationHistory } from "./invitation-history";
import { GeneralInformation } from "./workspace-church-profile";
import { Button } from "./ui/button";

type Invitation = { email: string | null; code: string; link: string; workspace: string };
const fieldClass = "mt-1 block h-11 w-full rounded-lg border border-[#dbe3dd] bg-white px-3 text-sm focus-visible:outline-[var(--brand)]";

export function WorkspaceSettings() {
  if (import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true") return <ConnectedWorkspaceSettings />;
  return <LegacyWorkspaceSettings />;
}

function ConnectedWorkspaceSettings() {
  const { authSession, workspace } = useAppStore();
  const membership = authSession?.provider === "connected"
    ? authSession.workspaces.find(({ code }) => code === workspace.code)
    : undefined;
  return <div className="space-y-6">
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17271f]">Workspace settings</h2>
      <p className="mt-1 text-sm text-[#65736b]">Manage invitations for {membership?.name ?? "this workspace"}.</p>
    </div>
    {membership
      ? <>
        <GeneralInformation key={`profile:${membership.code}`} workspace={membership} />
        <ConnectedInvitationPanel key={membership.code} workspace={membership} />
      </>
      : <p role="status" className="panel p-5 text-sm text-[#52635a]">Sign in and select a workspace to view its settings.</p>}
  </div>;
}

function ConnectedInvitationPanel({ workspace }: { workspace: WorkspaceIdentity }) {
  const [version, setVersion] = useState(0);
  if (workspace.role !== "owner" || workspace.scope === "individual") return <section className="panel space-y-2 p-5 sm:p-6">
    <h3 className="font-semibold">Invitations</h3>
    <p className="text-sm text-[#65736b]">{workspace.scope === "individual"
      ? "Invitations are not available in individual workspaces."
      : "Only the workspace owner can create, view, or revoke invitations."}</p>
  </section>;
  return <>
    <InviteForm connected lockToWorkspace targets={[workspace]} tiers={[]} preview={false} onCreated={() => setVersion((current) => current + 1)} />
    <InvitationHistory key={version} connected targets={[workspace]} initialWorkspace={workspace.code} />
  </>;
}

function LegacyWorkspaceSettings() {
  const { authSession, workspace, hierarchyLevels, setActivePage } = useAppStore();
  const preview = !supabase || workspace.code.startsWith("preview-");
  const [levels, setLevels] = useState<HierarchyLevel[] | null>(preview ? hierarchyLevels : null);
  const [history, setHistory] = useState({ workspace: "", version: 0 });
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
        <a href="/workspace-invitations" className="mt-2 inline-block text-sm font-semibold text-[var(--brand)] underline">Open connected workspace invitations</a>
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
      {(preview || targets.length > 0) && workspace.scope !== "individual" && <InviteForm key={workspace.code} targets={preview ? [workspace] : targets} tiers={[workspace.level, ...childLevels.map(({ name }) => name)]} preview={preview} onCreated={(code) => setHistory(({ version }) => ({ workspace: code, version: version + 1 }))} />}
      {!preview && targets.length > 0 && workspace.scope !== "individual" && <InvitationHistory key={history.version} targets={targets} initialWorkspace={history.workspace} />}
    </div>
  );
}

function CreateUnitForm({ levels, parentCode }: { levels: HierarchyLevel[]; parentCode: string }) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      const { error } = await supabase.rpc("create_tier_workspace", { p_parent: parentCode, p_level: level, p_name: name.trim() });
      if (error) throw new Error(error.message);
      const memberships = await getAuthenticatedWorkspaces();
      if (memberships.error) throw new Error("The workspace was created. Sign in again to refresh the workspace list.");
      useAppStore.setState((state) => ({
        authSession: state.authSession ? { ...state.authSession, workspaces: memberships.workspaces } : null,
      }));
      setMessage(`${name.trim()} was created and is ready for invitations.`);
      setName("");
      setLevel("");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Could not create this workspace.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="grid gap-4 border-t border-[#e7ece8] pt-4 sm:grid-cols-2 lg:gap-x-6">
    <label className="text-sm font-medium">Unit name<input className={fieldClass} required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <label className="text-sm font-medium">Tier<select className={fieldClass} required value={level} onChange={(event) => setLevel(event.target.value)}>
      <option value="">Choose a tier</option>
      {levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <Button type="submit" disabled={busy} className="w-fit"><Plus className="size-4" />{busy ? "Creating…" : "Create unit workspace"}</Button>
    {message && <p role={failed ? "alert" : "status"} className="text-sm sm:col-span-2">{message}</p>}
  </form>;
}

export function InviteForm({ targets, tiers, preview, onCreated, connected = false, lockToWorkspace = false }: { targets: WorkspaceIdentity[]; tiers: string[]; preview: boolean; onCreated: (workspace: string) => void; connected?: boolean; lockToWorkspace?: boolean }) {
  const [method, setMethod] = useState("email");
  const codeOnly = method === "code";
  const [tier, setTier] = useState("");
  const [target, setTarget] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<Invitation | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const tierOptions = [...new Set([...tiers, ...targets.map(({ level }) => level)].map(workspaceLevelLabel))];
  const matchingTargets = targets.filter(({ level }) => workspaceLevelLabel(level) === tier);
  const selectedTarget = lockToWorkspace ? (targets.length === 1 ? targets[0] : undefined) : matchingTargets.find(({ code }) => code === target);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || busy || !selectedTarget) return;
    setBusy(true);
    setMessage("");
    setFailed(false);
    setInvite(null);
    try {
      const recipient = codeOnly ? null : email.trim().toLowerCase();
      let code: unknown;
      if (connected) {
        const result = await invitationApi<{ code: string }>(`/api/workspaces/${encodeURIComponent(selectedTarget.code)}/invitations`, {
          method: "POST", body: { email: recipient, role: codeOnly ? "viewer" : role },
        });
        code = result.code;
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
      setInvite({ email: recipient, code, link: url.href, workspace: selectedTarget.name });
      onCreated(selectedTarget.code);
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Could not create the invitation.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel space-y-4 p-5 sm:p-6">
    <div>
      <h3 className="flex items-center gap-2 font-semibold"><UserPlus className="size-4 text-[var(--brand)]" />Invite someone</h3>
      <p className="mt-1 text-sm text-[#65736b]">{lockToWorkspace ? `Invite people to ${selectedTarget?.name ?? "this workspace"}.` : "Choose a tier, then the workspace they should join."} Each invitation is single use and expires after seven days.</p>
    </div>
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 lg:gap-x-6">
        {!lockToWorkspace && <>
        <div className="text-sm font-medium"><label htmlFor="invitation-tier">Tier</label><select id="invitation-tier" className={fieldClass} required value={tier} onChange={(event) => { setTier(event.target.value); setTarget(""); setInvite(null); setMessage(""); }}>
          <option value="">Choose a tier</option>
          {tierOptions.map((item) => <option key={item}>{item}</option>)}
        </select></div>
        <div className="text-sm font-medium"><label htmlFor="invitation-workspace">Workspace</label><select id="invitation-workspace" className={fieldClass} required value={selectedTarget?.code ?? ""} onChange={(event) => { setTarget(event.target.value); setInvite(null); setMessage(""); }}>
          <option value="">{!tier ? "Choose a tier first" : matchingTargets.length ? "Choose a workspace" : "No workspaces available"}</option>
          {matchingTargets.map((item) => <option value={item.code} key={item.code}>{item.name}</option>)}
        </select></div>
        {tier && matchingTargets.length === 0 && <p role="status" className="text-sm text-[#65736b] sm:col-span-2">{preview ? "This tier has no units in your preview workspace." : "There are no workspaces you can invite to at this tier. Create a unit workspace first."}</p>}
        </>}
        <div className="text-sm font-medium"><label htmlFor="invitation-method">Invitation method</label>
          <select id="invitation-method" className={fieldClass} value={method} onChange={(event) => { setMethod(event.target.value); setInvite(null); setMessage(""); }}>
            <option value="email">Email invitation</option>
            <option value="code">Code only (no email required)</option>
          </select>
        </div>
        <div className="text-sm font-medium"><label htmlFor="invitation-access">Access</label><select id="invitation-access" className={fieldClass} disabled={codeOnly} value={codeOnly ? "viewer" : role} onChange={(event) => { setRole(event.target.value); setInvite(null); }}>
          <option value="viewer">Member (view only)</option>
          <option value="admin">Admin</option>
        </select></div>
        {codeOnly
          ? <p className="text-sm text-[#65736b] sm:col-span-2">Share the code privately. It can be redeemed by anyone with a verified email and the code.</p>
          : <label className="text-sm font-medium">Recipient email<input className={fieldClass} type="email" required maxLength={254} value={email} onChange={(event) => { setEmail(event.target.value); setInvite(null); }} /></label>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={preview || busy || !selectedTarget} className="w-fit">{busy ? "Generating…" : codeOnly ? "Generate code" : "Create invitation"}</Button>
          {preview && <p className="text-sm text-[#65736b]">Invitation codes are available in connected workspaces.</p>}
        </div>
      </fieldset>
    </form>
    {invite && <div className="space-y-3 rounded-lg border border-[#dbe3dd] p-3">
      <p role="status" className="text-sm font-medium">Invitation ready for {invite.workspace}. Copy it before leaving this page.</p>
      <label className="block text-sm font-medium">Invitation code<input className={connected ? `${fieldClass} font-mono` : fieldClass} readOnly value={invite.code} onFocus={(event) => event.currentTarget.select()} /></label>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={async () => {
          setFailed(false);
          try { await navigator.clipboard.writeText(invite.code); setMessage("Invitation code copied."); }
          catch { setMessage("Select the invitation code above to copy it."); }
        }}><Copy className="size-4" />Copy code</Button>
        <Button variant="outline" onClick={async () => {
          try { await navigator.clipboard.writeText(invite.link); setMessage("Invitation link copied."); }
          catch { setMessage("Copy the code above or open the email draft."); }
        }}><Copy className="size-4" />Copy link</Button>
        {invite.email && <Button variant="outline" asChild><a href={`mailto:${encodeURIComponent(invite.email)}?subject=${encodeURIComponent("Your Scribe Log invitation")}&body=${encodeURIComponent(`Join your workspace: ${invite.link}\n\nInvitation code: ${invite.code}`)}`}><Mail className="size-4" />Open email draft</a></Button>}
      </div>
    </div>}
    {message && <p role={failed ? "alert" : "status"} className="text-sm">{message}</p>}
  </section>;
}
