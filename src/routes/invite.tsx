import { ConnectedInvitePage } from "@/components/connected-invite-page";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "@/components/access-layout";
import { AccessTransition, enterDashboard, workspaceFirstName } from "@/components/access-transition";
import { getAuthenticatedWorkspaces, signInWithSupabase, supabase } from "@/lib/supabase";
import { normalizeInvitationCode } from "@/lib/invitation-code";
import { useAppStore } from "@/store/app-store";

export const Route = createFileRoute("/invite")({
  component: import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true" ? ConnectedInvitePage : AcceptInvitation,
  head: () => ({ meta: [{ title: "Join a workspace — Scribe Log" }, { name: "robots", content: "noindex" }] }),
});

function AcceptInvitation() {
  const signIn = useAppStore((state) => state.signIn);
  const [token, setToken] = useState<string | null>(null);
  const [typedCode, setTypedCode] = useState("");
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("invitation");
    const code = normalizeInvitationCode(value, false);
    setToken(code ?? "");
    if (value && !code) setError("Enter the complete invitation code.");
  }, []);

  async function join(existingSession = false) {
    if (!token || !supabase || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!supabase) return;
      if (!existingSession && signup) {
        if (!name.trim()) throw new Error("Enter your name.");
        const { data, error: failure } = await supabase.auth.signUp({
          email: email.trim(), password, options: {
            emailRedirectTo: new URL("/returning", window.location.origin).href,
            data: { full_name: name.trim() },
          },
        });
        if (failure) throw failure;
        if (!data.session) {
          setSignup(false);
          setPassword("");
          setNotice("Check your email to confirm your account. Then reopen your original invitation link and sign in here.");
          return;
        }
      } else if (!existingSession) {
        const result = await signInWithSupabase(email.trim(), password);
        if (result.error) throw result.error;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in with a verified email address.");
      const { data: workspaceCode, error: failure } = await supabase.rpc("accept_workspace_invitation", { p_token: token });
      if (failure) throw new Error(failure.message);
      const memberships = await getAuthenticatedWorkspaces();
      const workspace = memberships.workspaces.find((item) => item.code === workspaceCode);
      if (!workspace) throw memberships.error ?? new Error("Could not open the invited workspace. Try again.");
      signIn({ userId: user.id, email: user.email ?? "", administrator: workspace.administrator,
        role: workspace.role, workspaces: memberships.workspaces }, workspace);
      setWelcome(workspaceFirstName(workspace.administrator));
      enterDashboard();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not accept this invitation. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = normalizeInvitationCode(typedCode, false);
    if (!code) { setError("Enter the complete invitation code."); return; }
    setError("");
    setToken(code);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void join();
  }

  if (welcome) return <AccessTransition firstName={welcome} />;
  if (busy || token === null) return <AccessTransition message={busy ? "Opening your workspace…" : "Loading invitation…"} />;
  return <AccessLayout returning>
    <section className={accessPanelClass}>
      <div className="space-y-2 border-b border-white/10 p-5 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Join your church workspace</h1>
        <p className="text-sm leading-6 text-[#acbcb2]">
          {token ? "Sign in with your email to accept the invitation." : "Enter the invitation code shared by your church."}
        </p>
      </div>
      {!token && <form className="space-y-4 p-5 sm:p-8" onSubmit={submitCode}>
        <AccessField label="Invitation code" required autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={64} value={typedCode} onChange={(event) => { setTypedCode(event.target.value); setError(""); }} />
        {error && <p role="alert" className="text-sm text-[#ffe3da]">{error}</p>}
        <button type="submit" className={accessActionClass}>Continue</button>
      </form>}
      {!!token && !supabase && <p role="alert" className="p-5 text-sm text-[#ffe3da] sm:p-8">Invitations are unavailable in this preview.</p>}
      {!!token && supabase && <form className="space-y-4 p-5 sm:p-8" onSubmit={submit}>
        {signup && <AccessField label="Your name" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />}
        <AccessField label="Email address" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        <AccessField label="Password" type="password" autoComplete={signup ? "new-password" : "current-password"}
          required minLength={signup ? 8 : undefined} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
        {notice && <p role="status" className="text-sm text-[#acbcb2]">{notice}</p>}
        <button className={accessActionClass}>{signup ? "Create account" : "Sign in and join"}</button>
        {!signup && <button type="button" className="block text-sm text-[#e1bb72] hover:underline" onClick={() => { void join(true); }}>Continue if already signed in</button>}
        <button type="button" className="text-sm text-[#e1bb72] hover:underline"
          onClick={() => { setSignup(!signup); setError(""); setNotice(""); }}>
          {signup ? "I already have an account" : "Create an account instead"}
        </button>
      </form>}
    </section>
  </AccessLayout>;
}
