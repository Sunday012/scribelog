import { useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";
import { getAuthenticatedWorkspaces, isSupabaseConfigured, sendPasswordRecovery, signInWithSupabase, supabase } from "@/lib/supabase";
import { parseWorkspaceLevel, workspaces } from "@/lib/data";
import { AccessTransition, enterDashboard, workspaceFirstName } from "./access-transition";
import { PhoneSignIn } from "./phone-sign-in";
import { invitationApi, type InvitationUser } from "@/lib/invitation-api";
import { useAppStore } from "@/store/app-store";

const connected = import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true";

export function LoginPage() {
  const signInToStore = useAppStore((state) => state.signIn);
  const [usePhone, setUsePhone] = useState(false);
  const [welcomeName, setWelcomeName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [error, setError] = useState("");

  const openDemo = () => {
    const requested = parseWorkspaceLevel(new URLSearchParams(window.location.search).get("level") ?? undefined);
    const workspace = workspaces.find((item) => item.level === requested) ?? workspaces[0];
    signInToStore({
      userId: `demo-${workspace.code}`, email: workspace.email,
      administrator: workspace.administrator, role: workspace.role, workspaces: [workspace],
    }, workspace);
    window.location.assign("/dashboard");
  };

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      if (connected) {
        await invitationApi("/api/auth/sign-in/email", { method: "POST", body: { email: email.trim(), password } });
        await openConnectedWorkspace();
        return;
      }
      const result = await signInWithSupabase(email.trim(), password);
      if (!result.configured) throw new Error("Account sign-in is unavailable in this preview. You can open the demo workspace below.");
      if (result.error) throw result.error;
      await openWorkspace(result.data?.user);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not sign you in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  async function openConnectedWorkspace() {
    const session = await invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session");
    if (!session?.user) throw new Error("Could not open your staging session. Sign in again.");
    setWelcomeName(workspaceFirstName(session.user.name));
    window.setTimeout(() => window.location.replace("/workspace-invitations"), 900);
  }

  async function openWorkspace(user: { id: string; email?: string } | null | undefined) {
    const memberships = await getAuthenticatedWorkspaces();
    if (memberships.error) throw memberships.error;
    const workspace = memberships.workspaces[0];
    if (!workspace || !user) throw new Error("No workspace was found for this account.");
    signInToStore({
      userId: user.id, email: user.email ?? "",
      administrator: workspace.administrator, role: workspace.role, workspaces: memberships.workspaces,
    }, workspace);
    setWelcomeName(workspaceFirstName(workspace.administrator));
    enterDashboard();
  }

  const recoverPassword = async () => {
    setError("");
    setRecoverySent(false);
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    try {
      const result = await sendPasswordRecovery(email.trim());
      if (result.error) throw result.error;
      setRecoverySent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not send recovery instructions.");
    }
  };

  if (welcomeName) return <AccessTransition firstName={welcomeName} />;
  if (submitting) return <AccessTransition message="Logging in…" />;

  return (
    <AccessLayout returning>
      <section className={accessPanelClass}>
        <div className="border-b border-white/10 p-5 sm:p-8">
          <LockKeyhole className="mb-4 size-6 text-[#e1bb72]" />
          <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Welcome back</h1>
          <p className="mt-2 text-sm leading-6 text-[#acbcb2]">Sign in to your church account.</p>
        </div>
        {usePhone && <PhoneSignIn connected={connected} onVerified={async () => {
          if (connected) { await openConnectedWorkspace(); return; }
          const result = await supabase?.auth.getUser();
          await openWorkspace(result?.data.user);
        }} />}
        {!usePhone && <form onSubmit={signIn} className="space-y-5 p-5 sm:p-8">
          <AccessField label="Email address" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <AccessField label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {!connected && isSupabaseConfigured && <button type="button" onClick={recoverPassword} className="text-sm text-[#e1bb72] hover:underline">Forgot password?</button>}
          {recoverySent && <p role="status" className="text-sm text-[#d5e4da]">Check your email for recovery instructions.</p>}
          {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
          <button type="submit" disabled={submitting} className={accessActionClass}>
            {submitting ? "Signing in…" : "Sign in"} <ArrowRight className="size-4" />
          </button>
          <div className="flex flex-wrap gap-4">
            {!connected && <a href="/workspace-invitations" className="text-sm text-[#e1bb72] underline underline-offset-4">Connected workspace invitations</a>}
            <a href="/invite" className="text-sm text-[#e1bb72] underline underline-offset-4">I have an invitation code</a>
            {!connected && !isSupabaseConfigured && <button type="button" onClick={openDemo} className="text-sm text-[#e1bb72] underline underline-offset-4">Open demo dashboard</button>}
          </div>
        </form>}
        {(connected || isSupabaseConfigured) && <button type="button" className="mx-5 mb-5 text-sm text-[#e1bb72] hover:underline sm:mx-8 sm:mb-8" onClick={() => { setUsePhone(!usePhone); setError(""); }}>
          {usePhone ? "Sign in with email" : "Sign in with phone"}
        </button>}
      </section>
    </AccessLayout>
  );
}
