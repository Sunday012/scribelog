import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { invitationApi, type InvitationRecord, type InvitationHistoryResult } from "@/lib/invitation-api";
import { supabase } from "@/lib/supabase";
import type { WorkspaceIdentity } from "@/lib/data";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { PillSelect } from "./ui/pill-select";

const pageSize = 20;
const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

export function InvitationHistory({ targets, initialWorkspace, connected = false }: { targets: WorkspaceIdentity[]; initialWorkspace: string; connected?: boolean }) {
  const [workspace, setWorkspace] = useState(initialWorkspace || targets[0]?.code || "");
  const selected = targets.find(({ code }) => code === workspace)?.code ?? targets[0]?.code;
  return <section className="panel space-y-4 p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-semibold">Invitation history</h3><p className="mt-1 text-sm text-[#65736b]">Track which invitations can still be used.</p></div>
      <PillSelect label="Filter by workspace" value={selected ?? ""} onValueChange={setWorkspace}
        className="w-full max-w-sm sm:flex sm:w-auto sm:items-center sm:gap-2"
        labelClassName="shrink-0 sm:mb-0" triggerClassName="min-h-10 sm:w-auto"
        options={targets.map(({ code, name, level }) => ({ value: code, label: `${name} · ${workspaceLevelLabel(level)}` }))} />
    </div>
    {selected && <InvitationList key={selected} workspace={selected} connected={connected} />}
  </section>;
}

function InvitationList({ workspace, connected }: { workspace: string; connected: boolean }) {
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ records: InvitationRecord[]; hasMore: boolean; request: string }>();
  const [error, setError] = useState("");
  const [revoking, setRevoking] = useState("");
  const [copying, setCopying] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [replacement, setReplacement] = useState("");
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const request = `${page}:${refresh}`;

  useEffect(() => {
    let current = true;
    setError("");
    async function load() {
      const offset = page * pageSize;
      if (connected) {
        return invitationApi<InvitationHistoryResult>(`/api/workspaces/${encodeURIComponent(workspace)}/invitations?offset=${offset}`);
      }
      if (!supabase) return { invitations: [], hasMore: false };
      const { data, error } = await supabase.rpc("list_workspace_invitation_history", { p_workspace: workspace, p_offset: offset });
      if (error) throw new Error(error.message);
      const invitations: InvitationRecord[] = data ?? [];
      return { invitations: invitations.slice(0, pageSize), hasMore: invitations.length > pageSize };
    }
    void load().then(({ invitations, hasMore }) => {
      if (current) setResult({ records: invitations, hasMore, request });
    }).catch((failure) => {
      if (current) setError(failure instanceof Error ? failure.message : "Could not load invitations.");
    });
    return () => { current = false; };
  }, [workspace, page, request, connected]);

  async function revoke(id: string) {
    if (revoking || copying) return;
    setError("");
    setRevoking(id);
    try {
      if (connected) {
        await invitationApi(`/api/workspaces/${encodeURIComponent(workspace)}/invitations/${encodeURIComponent(id)}`, { method: "DELETE" });
      } else {
        if (!supabase) throw new Error("The workspace is not connected.");
        const { error: failure } = await supabase.rpc("revoke_workspace_invitation", { p_workspace: workspace, p_id: id });
        if (failure) throw new Error(failure.message);
      }
      setRefresh((value) => value + 1);
      toast.success("Invitation revoked.");
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not revoke the invitation.");
    } finally {
      setRevoking("");
    }
  }

  async function copyCode(id: string, replace = false) {
    if (copying || revoking) return;
    setCopying(id);
    try {
      const { code } = await invitationApi<{ code: string }>(
        `/api/workspaces/${encodeURIComponent(workspace)}/invitations/${encodeURIComponent(id)}/${replace ? "replace-code" : "copy-code"}`,
        { method: "POST", body: {} },
      );
      if (!mounted.current) return;
      if (replace) { setReplacement(""); setRefresh((current) => current + 1); }
      try {
        await navigator.clipboard.writeText(code);
        if (mounted.current) toast.success(replace ? "Replacement code copied." : "Invitation code copied.");
      } catch {
        if (mounted.current) setManualCode(code);
      }
    } catch (failure) {
      if (mounted.current) toast.error(failure instanceof Error ? failure.message : "Could not copy the invitation code.");
    } finally {
      if (mounted.current) setCopying("");
    }
  }

  const records = result?.request === request ? result.records : undefined;
  const hasMore = result?.request === request && result.hasMore;
  return <>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {!error && !records && <p role="status" className="text-sm text-[#65736b]">Loading invitation history…</p>}
    {records?.length === 0 && <p className="text-sm text-[#65736b]">No invitations recorded for this workspace.</p>}
    {!!records?.length && <ul className="divide-y divide-[#e7ece8] rounded-lg border border-[#e7ece8]">
      {records.slice(0, pageSize).map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold">{record.email ?? "Code only"} · {record.setup_level_id ? `Admin setup${record.setup_tier ? " · " + record.setup_tier : ""}` : record.role === "admin" ? "Admin" : "Member"}</p>
          <p className="text-xs text-[#65736b]">Created {dateFormat.format(new Date(record.created_at))} · Expires {dateFormat.format(new Date(record.expires_at))}</p>
          {connected && record.status === "Active" && record.can_copy === false &&
            <p className="mt-1 text-xs text-[#65736b]">This older code wasn’t saved for copying.</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className={record.status === "Active" ? "rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand)]" : "rounded-full bg-[#eef1ee] px-2.5 py-1 text-xs font-semibold text-[#52635a]"}>{record.status}</span>
          {connected && record.status === "Active" && record.can_copy === false && (
            <Button type="button" variant="outline" disabled={!!revoking || !!copying} onClick={() => setReplacement(record.id)}>
              Replace code
            </Button>
          )}
          {connected && record.status === "Active" && record.can_copy && <Button type="button" variant="outline" disabled={!!revoking || !!copying} onClick={() => void copyCode(record.id)}>
            <Copy aria-hidden="true" className="size-4" />{copying === record.id ? "Copying…" : "Copy code"}
          </Button>}
          {record.status === "Active" && <Button type="button" variant="outline" disabled={!!revoking || !!copying} onClick={() => void revoke(record.id)}>
            {revoking === record.id ? "Revoking…" : "Revoke"}
          </Button>}
        </div>
      </li>)}
    </ul>}
    {replacement && <Dialog open onOpenChange={(open) => { if (!open && !copying) setReplacement(""); }}>
      <DialogContent aboveSheet>
        <DialogHeader title="Replace invitation code?" description="Anyone you sent the original code or link to will need the replacement. The new code uses the same access and expiry." />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={!!copying} onClick={() => setReplacement("")}>Cancel</Button>
          <Button type="button" disabled={!!copying} onClick={() => void copyCode(replacement, true)}>
            {copying ? "Replacing…" : "Replace and copy"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>}
    {manualCode && <Dialog open onOpenChange={(open) => { if (!open) setManualCode(""); }}>
      <DialogContent aboveSheet>
        <DialogHeader title="Copy invitation code" description="Automatic copying was blocked. Select and copy this code, then share it privately." />
        <label className="block text-sm font-medium">Invitation code
          <input readOnly value={manualCode} onFocus={(event) => event.currentTarget.select()}
            className="mt-1 w-full rounded-lg border border-[#dfe6e1] p-2 font-mono text-sm" />
        </label>
      </DialogContent>
    </Dialog>}
    {(page > 0 || hasMore) && <div className="flex gap-2">
      <Button variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button>
      <Button variant="outline" disabled={!hasMore} onClick={() => setPage((value) => value + 1)}>Next</Button>
    </div>}
  </>;
}
