import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "@/components/access-layout";
import { InvitationHistory } from "@/components/invitation-history";
import { SandboxActivation } from "@/components/sandbox-activation";
import { PhoneSignIn } from "@/components/phone-sign-in";
import { Button } from "@/components/ui/button";
import { InviteForm } from "@/components/workspace-settings";
import type { WorkspaceIdentity } from "@/lib/data";
import { invitationApi, invitationWorkspaces, type InvitationUser } from "@/lib/invitation-api";

export const Route = createFileRoute("/workspace-invitations")({
  component: WorkspaceInvitations,
  head: () => ({ meta: [{ title: "Workspace invitations — Scribe Log" }, { name: "robots", content: "noindex" }] }),
});

type Session = { user: InvitationUser; workspaces: WorkspaceIdentity[] };

async function readSession(): Promise<Session | null> {
  const session = await invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session");
  if (!session?.user) return null;
  return { user: session.user, workspaces: await invitationWorkspaces(session.user) };
}

function WorkspaceInvitations() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState("");
  const [history, setHistory] = useState({ workspace: "", refresh: 0 });

  useEffect(() => {
    let current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("invitation");
    if (token && /^[a-f0-9]{64}$/i.test(token)) setCode(token);
    void readSession().then((value) => {
      if (current) setSession(value);
    }).catch((failure) => {
      if (current) setError(failure.message);
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  async function finishSignIn() {
    const value = await readSession();
    if (!value) throw new Error("Could not find your sign-in session.");
    setError("");
    setSession(value);
  }

  async function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy) return;
    setBusy(true);
    setJoined("");
    setError("");
    try {
      const { workspaceId } = await invitationApi<{ workspaceId: string }>("/api/invitations/redeem", { method: "POST", body: { code } });
      const refreshed = await invitationWorkspaces(session.user);
      setSession({ user: session.user, workspaces: refreshed });
      setJoined(refreshed.find(({ code: id }) => id === workspaceId)?.name ?? "your workspace");
      setCode("");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not redeem this invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await invitationApi("/api/auth/sign-out", { method: "POST", body: {} });
      setSession(null);
      setJoined("");
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not sign out.");
    }
  }

  if (loading) return <AccessLayout returning><p role="status">Loading workspace invitations…</p></AccessLayout>;
  if (!session) return <InvitationSignIn onSignedIn={finishSignIn} initialError={error} />;
  const owners = session.workspaces.filter(({ role }) => role === "owner");
  return <main className="min-h-screen bg-[#f4f6f3] text-[#17271f]">
    <div className="mx-auto max-w-6xl space-y-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Link to="/dashboard" className="text-sm font-semibold text-[var(--brand)]">Scribe Log</Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Workspace invitations</h1>
          <p className="mt-1 text-sm text-[#65736b]">Signed in as {session.user.name}</p></div>
        <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
      </div>
      <SandboxActivation onActivated={async (id) => {
        const workspaces = await invitationWorkspaces(session.user);
        const activated = workspaces.find((workspace) => workspace.code === id);
        if (!activated) throw new Error("Could not load the test workspace. Try verifying again.");
        setSession({ user: session.user, workspaces });
      }} />
      <section className="panel space-y-3 p-5 sm:p-6">
        <h2 className="font-semibold">Join a workspace</h2>
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={redeem}>
          <label className="flex-1 text-sm font-medium" htmlFor="connected-invitation-code">Invitation code
            <input id="connected-invitation-code" autoComplete="off" className="mt-1 block h-11 w-full rounded-lg border border-[#dbe3dd] px-3" required maxLength={64} value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
          <Button type="submit" disabled={busy}>{busy ? "Joining…" : "Redeem code"}</Button>
        </form>
        {joined && <p role="status" className="text-sm font-semibold text-[var(--brand)]">Joined {joined}.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </section>
      <section className="panel space-y-3 p-5 sm:p-6">
        <h2 className="font-semibold">Your workspaces</h2>
        {session.workspaces.length ? <ul className="divide-y divide-[#e7ece8]">
          {session.workspaces.map((workspace) => <li key={workspace.code} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <p className="text-sm font-medium">{workspace.name} <span className="ml-2 text-xs text-[#65736b]">{workspace.level}</span></p>
            <p className="text-xs capitalize text-[#65736b]">{workspace.role === "viewer" ? "Member (view only)" : workspace.role}</p>
          </li>)}
        </ul> : <p className="text-sm text-[#65736b]">Enter an invitation code to join a workspace.</p>}
      </section>
      {owners.length > 0 && <>
        <InviteForm targets={owners} tiers={[]} preview={false} connected onCreated={(workspace) => setHistory(({ refresh }) => ({ workspace, refresh: refresh + 1 }))} />
        <InvitationHistory key={history.refresh} targets={owners} initialWorkspace={history.workspace} connected />
      </>}
    </div>
  </main>;
}

function InvitationSignIn({ onSignedIn, initialError }: { onSignedIn: () => Promise<void>; initialError: string }) {
  const [method, setMethod] = useState<"signin" | "signup" | "phone">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (method === "signup") {
        await invitationApi("/api/auth/sign-up/email", {
          method: "POST", body: { name: name.trim(), email: email.trim(), password, callbackURL: new URL("/workspace-invitations", window.location.origin).href },
        });
        setNotice("Check your email to verify your account, then reopen the invitation or sign in and enter its code.");
        setMethod("signin");
      } else {
        await invitationApi("/api/auth/sign-in/email", { method: "POST", body: { email: email.trim(), password } });
        await onSignedIn();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return <AccessLayout returning>
    <section className={accessPanelClass}>
      <div className="border-b border-white/10 p-5 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Workspace invitations</h1>
        <p className="mt-2 text-sm text-[#acbcb2]">Sign in to manage invitations or redeem a code.</p>
      </div>
      {method === "phone" ? <PhoneSignIn connected onVerified={onSignedIn} /> : <form onSubmit={submit} className="space-y-4 p-5 sm:p-8">
        {method === "signup" && <AccessField label="Name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />}
        <AccessField label="Email address" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <AccessField label="Password" type="password" autoComplete={method === "signup" ? "new-password" : "current-password"} required minLength={method === "signup" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <p role="alert" className="text-sm text-[#ffe3da]">{error}</p>}
        {notice && <p role="status" className="text-sm text-[#acbcb2]">{notice}</p>}
        <button type="submit" disabled={busy} className={accessActionClass}>{busy ? "Please wait…" : method === "signup" ? "Create account" : "Sign in"}</button>
      </form>}
      <div className="flex flex-wrap gap-4 px-5 pb-5 text-sm text-[#e1bb72] sm:px-8 sm:pb-8">
        {method !== "signin" && <button type="button" onClick={() => { setMethod("signin"); setError(""); }} className="hover:underline">Sign in with email</button>}
        {method !== "signup" && <button type="button" onClick={() => { setMethod("signup"); setError(""); }} className="hover:underline">Create an account</button>}
        {method !== "phone" && <button type="button" onClick={() => { setMethod("phone"); setError(""); }} className="hover:underline">Use a phone number</button>}
      </div>
    </section>
  </AccessLayout>;
}
