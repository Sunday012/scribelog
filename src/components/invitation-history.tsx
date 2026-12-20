import { toast } from "sonner";
import { useEffect, useState } from "react";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { invitationApi, type InvitationRecord, type InvitationHistoryResult } from "@/lib/invitation-api";
import { supabase } from "@/lib/supabase";
import type { WorkspaceIdentity } from "@/lib/data";
import { Button } from "./ui/button";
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
    if (revoking) return;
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
        </div>
        <div className="flex items-center gap-3">
          <span className={record.status === "Active" ? "rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand)]" : "rounded-full bg-[#eef1ee] px-2.5 py-1 text-xs font-semibold text-[#52635a]"}>{record.status}</span>
          {record.status === "Active" && <Button type="button" variant="outline" disabled={!!revoking} onClick={() => void revoke(record.id)}>
            {revoking === record.id ? "Revoking…" : "Revoke"}
          </Button>}
        </div>
      </li>)}
    </ul>}
    {(page > 0 || hasMore) && <div className="flex gap-2">
      <Button variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button>
      <Button variant="outline" disabled={!hasMore} onClick={() => setPage((value) => value + 1)}>Next</Button>
    </div>}
  </>;
}
