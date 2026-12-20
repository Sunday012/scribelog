import { toast } from "sonner";
import { useEffect, useState, type FormEvent } from "react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";
import { EmailVerificationNotice } from "./email-verification-notice";
import { navigateWithSuccess } from "./app-toasts";
import { ChurchProfileStep } from "./church-profile-step";
import { connectedDashboardUrl } from "@/lib/connected-workspace";
import { invitationApi, invitationWorkspaces, type InvitationUser } from "@/lib/invitation-api";
import { normalizeInvitationCode } from "@/lib/invitation-code";
import type { WorkspaceIdentity } from "@/lib/data";

type VerifiedUser = InvitationUser & { emailVerified: boolean };
type Setup = { tier: string; parentName: string };
type Redemption = { setup: Setup } | { workspaceId: string; setupProfile?: boolean };

function currentSession() {
  return invitationApi<{ user: VerifiedUser } | null>("/api/auth/get-session");
}

export function ConnectedInvitePage() {
  const [user, setUser] = useState<VerifiedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [churchName, setChurchName] = useState("");
  const [profile, setProfile] = useState<WorkspaceIdentity | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");

  useEffect(() => {
    let active = true;
    setCode(new URLSearchParams(window.location.hash.slice(1)).get("invitation") ?? "");
    void currentSession().then((session) => {
      if (active) setUser(session?.user ?? null);
    }).catch((failure) => {
      if (active) setError(failure instanceof Error ? failure.message : "Couldn’t check your sign-in session.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || busy) return;
    setBusy(true);
    setError("");
    try {
      if (!user?.emailVerified) {
        const address = email.trim();
        if (signup) {
          if (!name.trim()) throw new Error("Enter your name.");
          await invitationApi("/api/auth/sign-up/email", { method: "POST", body: {
            name: name.trim(), email: address, password, callbackURL: new URL("/invite", window.location.origin).href,
          } });
          setSignup(false);
          setVerificationEmail(address);
        } else {
          await invitationApi("/api/auth/sign-in/email", { method: "POST", body: { email: address, password } });
          const session = await currentSession();
          if (!session?.user.emailVerified) throw new Error("Verify your email before continuing.");
          setUser(session.user);
        }
        setPassword("");
        return;
      }

      const normalized = normalizeInvitationCode(code, true);
      if (!normalized) throw new Error("Enter the complete invitation code.");
      const result = await invitationApi<Redemption>("/api/invitations/redeem", {
        method: "POST", body: { code: normalized, churchName: setup ? churchName.trim() : undefined },
      });
      if ("setup" in result) {
        setSetup(result.setup);
        const url = new URL(window.location.href);
        url.hash = new URLSearchParams({ invitation: code.trim() }).toString();
        window.history.replaceState(window.history.state, "", url.href);
        return;
      }
      if (result.setupProfile) {
        const workspace = (await invitationWorkspaces(user)).find(({ code }) => code === result.workspaceId);
        if (!workspace) throw new Error("The church was created. Try this invitation again to open its profile.");
        setProfile(workspace);
        if (setup) toast.success("Church workspace created.");
      } else {
        navigateWithSuccess(connectedDashboardUrl(result.workspaceId), "Workspace opened.");
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t continue. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (verificationEmail) return <EmailVerificationNotice email={verificationEmail} returning onContinue={() => setVerificationEmail("")} />;

  if (profile) return <ChurchProfileStep workspace={profile} preview={false}
    onContinue={(saved) => {
      const href = connectedDashboardUrl(profile.code);
      if (saved) navigateWithSuccess(href, "Church profile saved.");
      else window.location.replace(href);
    }} />;

  const verified = Boolean(user?.emailVerified);
  const title = setup ? "Create your church" : verified ? "Enter your invitation code" : signup ? "Create your account" : "Sign in to join your church";
  return <AccessLayout returning>
    <section className={accessPanelClass}>
      <div className="space-y-2 border-b border-white/10 p-5 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="text-sm leading-6 text-[#acbcb2]">{setup
          ? `Set up a ${setup.tier} church under ${setup.parentName}.`
          : verified ? "Use the invitation code shared by your church." : "Sign in or create an account to use your church invitation."}</p>
      </div>
      {loading ? <p role="status" className="p-5 text-sm sm:p-8">Checking your session…</p> : <form onSubmit={submit} className="space-y-4 p-5 sm:p-8">
        <fieldset disabled={busy} className="space-y-4">
          {setup ? (
            <AccessField label="Church name" required minLength={2} maxLength={100} value={churchName} onChange={(event) => setChurchName(event.target.value)} />
          ) : verified ? (
            <AccessField label="Invitation code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={80}
              value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} />
          ) : <>
            {signup && <AccessField label="Your name" required maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />}
            <AccessField label="Email address" type="email" required maxLength={254} autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
            <AccessField label="Password" type="password" required minLength={signup ? 8 : undefined} maxLength={72}
              autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} />
          </>}
        </fieldset>
        {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
        <button disabled={busy} type="submit" className={accessActionClass}>
          {busy ? "Please wait…" : setup ? "Create church" : verified ? "Use invitation code" : signup ? "Create account" : "Sign in"}
        </button>
        {!verified && <button disabled={busy} type="button" className="text-sm text-[#e1bb72] underline underline-offset-4"
          onClick={() => { setSignup(!signup); setError(""); setPassword(""); }}>
          {signup ? "Sign in instead" : "Create an account"}
        </button>}
      </form>}
    </section>
  </AccessLayout>;
}
