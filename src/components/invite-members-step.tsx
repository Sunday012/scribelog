import { toast } from "sonner";
import { useState, type FormEvent } from "react";
import { PillSelect } from "./ui/pill-select";
import { Copy, Plus, Trash2, UsersRound } from "lucide-react";
import { AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";
import type { WorkspaceIdentity } from "@/lib/data";
import { invitationApi } from "@/lib/invitation-api";
import { normalizeInvitationCode } from "@/lib/invitation-code";
import { supabase } from "@/lib/supabase";

type Row = { id: number; email: string; role: "viewer" | "admin" };
type Invitation = { email: string; token: string };

export function InviteMembersStep({ workspace, preview, connected = false, onDone }: {
  workspace: WorkspaceIdentity; preview: boolean; connected?: boolean; onDone: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([{ id: 0, email: "", role: "viewer" }]);
  const [nextId, setNextId] = useState(1);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const count = rows.filter((row) => row.email.trim()).length;

  function edit(id: number, patch: Partial<Pick<Row, "email" | "role">>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !count) return;
    setError("");
    setNotice("");
    const invites = rows.filter((row) => row.email.trim())
      .map((row) => ({ email: row.email.trim().toLowerCase(), role: row.role }));
    if (new Set(invites.map((row) => row.email)).size !== invites.length) {
      setError("Enter each email address only once.");
      return;
    }
    if (preview || (!connected && !supabase)) {
      setNotice("Preview only. No invitations were created.");
      return;
    }
    setBusy(true);
    try {
      if (connected) {
        const created: Invitation[] = [];
        const failed: string[] = [];
        for (const invite of invites) {
          try {
            const { code } = await invitationApi<{ code: string }>(
              `/api/workspaces/${encodeURIComponent(workspace.code)}/invitations`,
              { method: "POST", body: invite },
            );
            const token = normalizeInvitationCode(code);
            if (!token) throw new Error("Invalid invitation response.");
            created.push({ email: invite.email, token });
          } catch (failure) {
            const message = failure instanceof Error ? failure.message : "Could not create invitation.";
            failed.push(`${invite.email}: ${message}`);
          }
        }
        setInvitations(created);
        if (failed.length) {
          setError(failed.join(" "));
          if (created.length) toast.warning(`${created.length} of ${invites.length} invitations created.`);
          else toast.error("Couldn’t create the invitations.");
        } else {
          toast.success(created.length === 1 ? "Invitation created." : "Invitations created.");
        }
        return;
      }
      const { data, error: failure } = await supabase!.rpc("create_workspace_invitations", {
        p_workspace: workspace.code, p_invites: invites,
      });
      if (failure) throw new Error(
        ["PGRST202", "42883"].includes(failure.code) ? "Invitations aren’t available yet. You can skip this step." : failure.message,
      );
      if (!Array.isArray(data) || data.length !== invites.length) throw new Error("Could not create all invite links. Please try again.");
      setInvitations(data);
      toast.success(data.length === 1 ? "Invitation created." : "Invitations created.");
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not create invitations.");
    } finally {
      setBusy(false);
    }
  }

  function link(token: string) {
    const url = new URL("/invite", window.location.origin);
    url.hash = new URLSearchParams({ invitation: token }).toString();
    return url.href;
  }

  return (
    <AccessLayout>
      <section aria-labelledby="invite-members-heading" className={accessPanelClass}>
        <div className="border-b border-white/10 p-5 sm:p-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#e1bb72]">Final step · {workspace.name}</p>
          <UsersRound aria-hidden className="mb-4 size-6 text-[#e1bb72]" />
          <h1 id="invite-members-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">Invite members</h1>
          <p className="mt-2 text-sm leading-6 text-[#acbcb2]">Give people in your church access to this workspace.</p>
        </div>
        {invitations.length ? (
          <div className="space-y-4 p-5 sm:p-8">
            <p className="text-sm text-[#dce5dd]">Send each link to the matching email address. Links expire in 7 days.</p>
            {invitations.map((invite) => <div key={invite.email} className="grid gap-2">
              <label className="grid gap-1 text-sm text-[#dce5dd]">
                <span className="break-all">{invite.email}</span>
                <input value={link(invite.token)} readOnly onFocus={(event) => event.currentTarget.select()}
                  className="w-full min-w-0 rounded-lg border border-[#3c5047] bg-[#14231d] px-3 py-2 text-sm" />
              </label>
              <button type="button" className="flex w-fit items-center gap-2 text-sm text-[#e1bb72] hover:underline" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link(invite.token));
                  toast.success("Invitation link copied.");
                } catch {
                  toast.error("Couldn’t copy the link.", { description: "Select the link and copy it manually." });
                }
              }}><Copy aria-hidden className="size-4" /> Copy link</button>
            </div>)}
            {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
            <p role="status" className="text-sm text-[#dce5dd]">{notice}</p>
            <button type="button" className={accessActionClass} onClick={onDone}>Continue to dashboard</button>
          </div>
        ) : (
          <form className="space-y-4 p-5 sm:p-8" onSubmit={create}>
            <fieldset disabled={busy} className="space-y-2">
              <legend className="mb-3 text-sm font-medium text-[#dce5dd]">Email addresses</legend>
              {rows.map((row, index) => (
                <div key={row.id} className="flex min-w-0 items-center gap-1 rounded-lg border border-[#3c5047] bg-[#14231d] px-2 focus-within:border-[#e1bb72] sm:gap-2 sm:px-3">
                  <input type="email" maxLength={254} aria-label={`Email address ${index + 1}`} value={row.email}
                    onChange={(event) => edit(row.id, { email: event.target.value })} placeholder="you@example.org"
                    className="min-h-12 w-0 flex-1 bg-transparent text-base placeholder:text-[#8d9d93] focus-visible:outline-[#e1bb72]" />
                  <PillSelect label={`Role for email ${index + 1}`} dark disabled={busy} value={row.role}
                    onValueChange={(value) => edit(row.id, { role: value as Row["role"] })}
                    className="shrink-0" labelClassName="sr-only" triggerClassName="min-h-9 gap-1.5 px-2.5"
                    options={[{ value: "viewer", label: "Member" }, { value: "admin", label: "Admin" }]} />
                  {rows.length > 1 && <button type="button" aria-label={`Remove email ${index + 1}`}
                    onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
                    className="grid size-8 shrink-0 place-items-center rounded text-[#acbcb2] hover:bg-white/10 hover:text-white"><Trash2 aria-hidden className="size-4" /></button>}
                </div>
              ))}
              <p className="pt-1 text-xs leading-5 text-[#acbcb2]">Members can view records. Admins can manage them.</p>
              <button type="button" disabled={rows.length >= 10} onClick={() => {
                setRows((current) => [...current, { id: nextId, email: "", role: "viewer" }]);
                setNextId(nextId + 1);
              }} className="flex items-center gap-2 py-2 text-sm text-[#e1bb72] hover:underline disabled:opacity-50">
                <Plus aria-hidden className="size-4" /> Add more
              </button>
            </fieldset>
            {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
            {notice && <p role="status" className="text-sm text-[#dce5dd]">{notice}</p>}
            <button type="submit" className={accessActionClass} disabled={busy || !count}>
              {busy ? "Creating links…" : count ? `Create invite links (${count})` : "Create invite links"}
            </button>
            <button type="button" onClick={onDone} disabled={busy}
              className="mx-auto block text-sm text-[#e1bb72] hover:underline disabled:opacity-50">Skip for now</button>
          </form>
        )}
      </section>
    </AccessLayout>
  );
}
