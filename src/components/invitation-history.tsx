import { useEffect, useState } from "react";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { supabase } from "@/lib/supabase";
import type { WorkspaceIdentity } from "@/lib/data";
import { Button } from "./ui/button";

type InvitationRecord = {
  id: string;
  email: string | null;
  role: "viewer" | "admin";
  created_at: string;
  expires_at: string;
  status: "Active" | "Used" | "Expired" | "Revoked" | "Inactive";
};

const pageSize = 20;
const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

export function InvitationHistory({ targets, initialWorkspace }: { targets: WorkspaceIdentity[]; initialWorkspace: string }) {
  const [workspace, setWorkspace] = useState(initialWorkspace || targets[0]?.code || "");
  const selected = targets.find(({ code }) => code === workspace)?.code ?? targets[0]?.code;
  return <section className="panel space-y-4 p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-semibold">Invitation history</h3><p className="mt-1 text-sm text-[#65736b]">Track which invitations can still be used.</p></div>
      <div className="text-sm">
        <label htmlFor="invitation-history-workspace" className="mr-2 font-medium">Filter by workspace</label>
        <select id="invitation-history-workspace" className="rounded-lg border border-[#dbe3dd] bg-white p-2" value={selected} onChange={(event) => setWorkspace(event.target.value)}>
          {targets.map(({ code, name, level }) => <option key={code} value={code}>{name} · {workspaceLevelLabel(level)}</option>)}
        </select>
      </div>
    </div>
    {selected && <InvitationList key={selected} workspace={selected} />}
  </section>;
}

function InvitationList({ workspace }: { workspace: string }) {
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ records: InvitationRecord[]; request: string }>();
  const [error, setError] = useState("");
  const [revoking, setRevoking] = useState("");
  const request = `${page}:${refresh}`;

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    setError("");
    void supabase.rpc("list_workspace_invitation_history", { p_workspace: workspace, p_offset: page * pageSize }).then(({ data, error: failure }) => {
      if (!current) return;
      if (failure) setError(failure.message);
      else setResult({ records: data ?? [], request });
    });
    return () => { current = false; };
  }, [workspace, page, request]);

  async function revoke(id: string) {
    if (!supabase || revoking) return;
    setError("");
    setRevoking(id);
    try {
      const { error: failure } = await supabase.rpc("revoke_workspace_invitation", { p_workspace: workspace, p_id: id });
      if (failure) throw new Error(failure.message);
      setRefresh((value) => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not revoke the invitation.");
    } finally {
      setRevoking("");
    }
  }

  const records = result?.request === request ? result.records : undefined;
  return <>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {!error && !records && <p role="status" className="text-sm text-[#65736b]">Loading invitation history…</p>}
    {records?.length === 0 && <p className="text-sm text-[#65736b]">No invitations recorded for this workspace.</p>}
    {!!records?.length && <ul className="divide-y divide-[#e7ece8] rounded-lg border border-[#e7ece8]">
      {records.slice(0, pageSize).map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold">{record.email ?? "Code only"} · {record.role === "admin" ? "Admin" : "Member"}</p>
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
    {(page > 0 || (records?.length ?? 0) > pageSize) && <div className="flex gap-2">
      <Button variant="outline" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</Button>
      <Button variant="outline" disabled={(records?.length ?? 0) <= pageSize} onClick={() => setPage((value) => value + 1)}>Next</Button>
    </div>}
  </>;
}
