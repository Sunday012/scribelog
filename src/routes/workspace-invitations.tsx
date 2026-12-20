import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Building2, CheckCircle2, CircleAlert, KeyRound, LogOut } from "lucide-react";
import { ScribeMark } from "@/components/brand-mark";
import { AccessTransition } from "@/components/access-transition";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "@/components/access-layout";
import { InvitationHistory } from "@/components/invitation-history";
import { normalizeInvitationCode } from "@/lib/invitation-code";
import { SandboxActivation } from "@/components/sandbox-activation";
import { PhoneSignIn } from "@/components/phone-sign-in";
import { Button } from "@/components/ui/button";
import { InviteForm } from "@/components/workspace-settings";
import type { WorkspaceIdentity } from "@/lib/data";
import { invitationApi, invitationWorkspaces, type InvitationUser } from "@/lib/invitation-api";

export const Route = createFileRoute("/workspace-invitations")({
  component: WorkspaceAccessRoute,
  head: () => ({ meta: [{ title: "Workspace invitations — Scribe Log" }, { name: "robots", content: "noindex" }] }),
});

const connectedOnboarding = import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true";

function WorkspaceAccessRoute() {
  return connectedOnboarding ? <LegacyWorkspaceRedirect /> : <WorkspaceInvitations />;
}

function LegacyWorkspaceRedirect() {
  useEffect(() => {
    const invitation = normalizeInvitationCode(new URLSearchParams(window.location.hash.slice(1)).get("invitation"));
    window.location.replace(invitation
      ? "/invite#" + new URLSearchParams({ invitation })
      : "/dashboard");
  }, []);
  return <AccessTransition message="Opening your workspace…" />;
}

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
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [history, setHistory] = useState({ workspace: "", refresh: 0 });

  useEffect(() => {
    let current = true;
    const token = normalizeInvitationCode(new URLSearchParams(window.location.hash.slice(1)).get("invitation"));
    if (token) setCode(token);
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
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      await invitationApi("/api/auth/sign-out", { method: "POST", body: {} });
      setSession(null);
      setJoined("");
      setError("");
    } catch (failure) {
      setSignOutError(failure instanceof Error ? failure.message : "Could not sign out.");
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) return <AccessLayout returning><p role="status">Loading workspace invitations…</p></AccessLayout>;
  if (!session) return <InvitationSignIn onSignedIn={finishSignIn} initialError={error} />;
  const owners = session.workspaces.filter(({ role }) => role === "owner");
  const displayName = session.user.name.trim() || "Workspace member";
  const count = session.workspaces.length;
  return <div className="min-h-screen bg-[#f3f6f2] text-[#17271f]">
    <header className="border-b border-[#dfe6e0] bg-[#fcfdfb]">
      <div className="mx-auto flex min-h-[72px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link to={connectedOnboarding ? "/" : "/dashboard"} className="inline-flex shrink-0 items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24614e]">
          <span className="grid size-9 place-items-center rounded-[11px] bg-[#163d33]"><ScribeMark inverse className="size-6" /></span>
          Scribe Log
        </Link>
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <span className="hidden truncate text-sm text-[#53655b] sm:block" title={displayName}>{displayName}</span>
          <Button type="button" variant="outline" disabled={signingOut || busy} onClick={() => void signOut()}>
            <LogOut aria-hidden="true" className="size-4" /> {signingOut ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
    </header>
    <main className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-5 sm:space-y-6 sm:px-8 sm:pt-8">
      {signOutError && <p role="alert" className="rounded-xl border border-[#e6c3ba] bg-[#fcf0ec] px-4 py-3 text-sm text-[#852b24]">{signOutError}</p>}
      <section aria-labelledby="workspace-invitations-heading" className="relative isolate overflow-hidden rounded-[24px] border border-[#204639] bg-[#14382f] px-6 py-8 text-[#f8faf6] shadow-sm sm:px-9 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] overflow-hidden bg-[radial-gradient(ellipse_at_right,#326552_0%,transparent_72%)] sm:block">
          <div className="absolute -right-16 -top-28 size-[420px] rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-20 size-[356px] rounded-full border border-white/10" />
          <div className="absolute right-0 -top-12 size-[292px] rounded-full border border-[#edd499]/25" />
          <span className="absolute right-24 top-1/2 grid size-[76px] -translate-y-1/2 rotate-6 place-items-center rounded-[23px] border border-[#e4c681]/25 bg-[#254e41] shadow-lg shadow-black/15">
            <Building2 className="size-9 text-[#f0cd82]" strokeWidth={1.5} />
          </span>
        </div>
        <div className="relative sm:max-w-[63%]">
          <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#eac87d]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#eac87d]" /> Workspace access
          </p>
          <h1 id="workspace-invitations-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-[40px] sm:leading-tight">Workspace invitations</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#d2e5d9] sm:text-base">Join a church workspace or manage invitations for a workspace you own.</p>
          <p className="mt-4 break-words text-xs text-[#d2e5d9] sm:hidden">Signed in as {displayName}</p>
        </div>
      </section>

      {!connectedOnboarding && <SandboxActivation onActivated={async (id) => {
        const workspaces = await invitationWorkspaces(session.user);
        if (!workspaces.some((workspace) => workspace.code === id)) {
          throw new Error("Could not load the test workspace. Try verifying again.");
        }
        setSession({ user: session.user, workspaces });
      }} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-6">
        <section aria-labelledby="join-workspace-heading" className="panel min-w-0 p-5 sm:p-6">
          <div className="mb-6 flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-[13px] border border-[#eddfb9] bg-[#f8efda] text-[#764e06]">
              <KeyRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 id="join-workspace-heading" className="text-lg font-semibold">Join a workspace</h2>
              <p id="invitation-code-hint" className="mt-1 text-sm leading-5 text-[#53655b]">Paste the code shared by a workspace owner.</p>
            </div>
          </div>
          {connectedOnboarding ? <Link to="/invite" className="inline-flex rounded-lg bg-[#21624f] px-4 py-2.5 font-medium text-white hover:bg-[#184e3e]">Enter invitation code</Link> : <form className="space-y-4" onSubmit={redeem}>
            <label className="block text-sm font-medium" htmlFor="connected-invitation-code">Invitation code</label>
            <input id="connected-invitation-code" aria-describedby="invitation-code-hint" autoComplete="off" autoCapitalize="none" spellCheck={false}
              className="!mt-2 block h-12 w-full min-w-0 rounded-xl border border-[#cbd8cf] bg-[#f9fbf8] px-3.5 text-base placeholder:text-sm placeholder:text-[#68796e] focus-visible:border-[#317560] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#317560]"
              placeholder="Paste your invitation code" required maxLength={64} value={code} onChange={(event) => setCode(event.target.value)} />
            <Button type="submit" className="h-11 w-full justify-center bg-[#21624f] hover:bg-[#184e3e]" disabled={busy || signingOut || !code.trim()}>
              {busy ? "Joining…" : "Redeem code"} <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </form>}
          {joined && <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-[#cee3d5] bg-[#eef7ef] px-3.5 py-3 text-sm font-medium text-[#235743]"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span className="break-words">Joined {joined}.</span></p>}
          {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[#e6c3ba] bg-[#fcf0ec] px-3.5 py-3 text-sm text-[#852b24]"><CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span>{error}</span></p>}
        </section>

        <section aria-labelledby="your-workspaces-heading" className="panel min-w-0 p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 id="your-workspaces-heading" className="text-lg font-semibold">Your workspaces</h2>
              <p className="mt-1 text-sm leading-5 text-[#53655b]">Church workspaces linked to this account.</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#eaf1eb] px-3 py-1 text-xs font-semibold text-[#345b49]">{count} {count === 1 ? "workspace" : "workspaces"}</span>
          </div>
          {count ? <ul className="divide-y divide-[#e5ece6] rounded-xl border border-[#e1e9e3]">
            {session.workspaces.map((workspace) => <li key={workspace.code} className="flex flex-wrap items-center gap-3 p-3 sm:p-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-[#e9f2eb] text-[#24614e]"><Building2 aria-hidden="true" className="size-[18px]" /></span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold">{workspace.name}</p>
                <p className="mt-0.5 break-words text-xs text-[#53655b]">{workspaceLevelLabel(workspace.level)}</p>
              </div>
              <span className="shrink-0 rounded-full border border-[#dce6df] bg-[#f3f7f2] px-2.5 py-1 text-xs font-medium capitalize text-[#3c594c]">{workspace.role === "viewer" ? "Member · view only" : workspace.role}</span>
            </li>)}
          </ul> : <div className="grid justify-items-center rounded-[16px] border border-dashed border-[#d1dfd4] bg-[#f8faf7] px-4 py-7 text-center">
            <span className="mb-3 grid size-11 place-items-center rounded-[13px] bg-[#e8f1e9] text-[#2f6653]"><Building2 aria-hidden="true" className="size-5" /></span>
            <p className="text-sm font-semibold">No workspaces yet</p>
            <p className="mt-1.5 max-w-[29ch] text-sm leading-5 text-[#53655b]">Once you redeem an invitation, your workspace will appear here.</p>
          </div>}
        </section>
      </div>

      {owners.length > 0 && <section aria-labelledby="manage-workspace-invitations" className="space-y-4 pt-1">
        <h2 id="manage-workspace-invitations" className="text-lg font-semibold">Manage invitations</h2>
        <InviteForm targets={owners} tiers={[]} preview={false} connected onCreated={(workspace) => setHistory(({ refresh }) => ({ workspace, refresh: refresh + 1 }))} />
        <InvitationHistory key={history.refresh} targets={owners} initialWorkspace={history.workspace} connected />
      </section>}
    </main>
  </div>;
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
