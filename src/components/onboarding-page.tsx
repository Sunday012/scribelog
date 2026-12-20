import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, KeyRound, LoaderCircle } from "lucide-react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";
import type { WorkspaceIdentity } from "@/lib/data";
import { activateChurch, registerWorkspaceOwner, verifyPaidCode } from "@/lib/onboarding";
import { isSupabaseConfigured, signInWithSupabase, supabase } from "@/lib/supabase";
import { invitationApi, invitationWorkspaces, type InvitationUser } from "@/lib/invitation-api";
import { connectedDashboardUrl } from "@/lib/connected-workspace";
import { useAppStore } from "@/store/app-store";
import { ChurchProfileStep } from "./church-profile-step";
import { markWorkspaceWelcome } from "./workspace-welcome";
import { InviteMembersStep } from "./invite-members-step";
import { AccessTransition, enterDashboard, workspaceFirstName } from "./access-transition";

const steps = [
  { title: "Enter your activation code", short: "Activation", description: "Use the code issued after payment and the email it was issued to." },
  { title: "Create your account", short: "Account", description: "Add the name and password you’ll use to sign in." },
  { title: "Choose your responsibilities", short: "Responsibilities", description: "Select any areas you look after in your church." },
  { title: "Create your church", short: "Church", description: "Enter the name you want to use for your church workspace." },
  { title: "Confirm your email", short: "Confirm email", description: "Open the confirmation link in your email, then return here to finish setup." },
];

const responsibilitiesList = ["Church leadership", "Administration", "Finance", "Membership", "Ministry", "Property & assets"];

const connected = import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true";
const onboardingApi = "/api/activation/sandbox/onboarding";
type CheckoutConfig = { enabled: boolean; codeOnboarding?: boolean; amount?: string; currency?: string };

export function OnboardingPage() {
  const signIn = useAppStore((state) => state.signIn);
  const [step, setStep] = useState(0);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [churchName, setChurchName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  const [confirmedAccount, setConfirmedAccount] = useState(false);
  const [finishStep, setFinishStep] = useState<"profile" | "invite" | "welcome">("profile");
  const [createdChurch, setCreatedChurch] = useState<WorkspaceIdentity | null>(null);

  const [connectedUser, setConnectedUser] = useState<InvitationUser | null>(null);
  const [checkout, setCheckout] = useState<CheckoutConfig>();
  const [checkoutReturned, setCheckoutReturned] = useState(false);
  const [accountMode, setAccountMode] = useState<"signup" | "signin">("signup");

  useEffect(() => {
    if (!connected) return;
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const returned = params.get("sandbox_return") === "1";
    const resume = params.get("sandbox_resume") === "1";
    const checkoutIntent = params.get("sandbox_checkout") === "1";
    setCheckoutReturned(returned);
    if (resume || returned) setAccountMode("signin");
    void invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session").then(async (session) => {
      if (!active) return;
      if (!session?.user) {
        if (resume || returned || checkoutIntent) setStep(1);
        return;
      }
      setConnectedUser(session.user);
      setEmail(session.user.email);
      const config = await invitationApi<CheckoutConfig>("/api/activation/sandbox");
      if (!active) return;
      setCheckout(config);
      if (returned && config.enabled && config.codeOnboarding) {
        try {
          const result = await invitationApi<{ code?: string; workspaceId?: string }>(onboardingApi + "/code", { method: "POST", body: {} });
          if (!active) return;
          if (result.workspaceId) { window.location.replace(connectedDashboardUrl(result.workspaceId)); return; }
          if (!result.code) throw new Error("Couldn’t load your activation code. Try again.");
          setCode(result.code);
          setNotice("Payment verified. Select Verify code to continue.");
          setCheckoutReturned(false);
          const url = new URL(window.location.href);
          url.searchParams.delete("sandbox_return");
          url.searchParams.delete("checkout_id");
          window.history.replaceState(window.history.state, "", url);
        } catch (failure) {
          if (active) setError(failure instanceof Error ? failure.message : "Couldn’t check your sandbox payment.");
        }
      }
    }).catch(() => {
      if (active) setError("Couldn’t check the staging session. Refresh and try again.");
    });
    return () => { active = false; };
  }, []);

  const go = (next: number) => {
    setError("");
    setNotice("");
    setStep(next);
  };

  async function createChurch() {
    if (connected && !preview) {
      if (!connectedUser) throw new Error("Sign in with your verified staging email first.");
      const { workspaceId } = await invitationApi<{ workspaceId: string }>(onboardingApi + "/redeem", {
        method: "POST", body: { code: code.trim(), churchName: churchName.trim(), responsibilities },
      });
      const workspace = (await invitationWorkspaces(connectedUser)).find((item) => item.code === workspaceId);
      if (!workspace) throw new Error("Church created, but we couldn’t load it. Try again without paying again.");
      setCode("");
      setFinishStep("profile");
      setCreatedChurch(workspace);
    } else if (preview) {
      const id = `preview-${crypto.randomUUID()}`;
      const workspace: WorkspaceIdentity = {
        code: id, name: churchName.trim(), level: "Headquarters", parentCode: null,
        administrator: displayName.trim(), email: "", role: "owner",
      };
      signIn({ userId: id, email: "", administrator: workspace.administrator, role: workspace.role, workspaces: [workspace] }, workspace);
      setCreatedChurch(workspace);
    } else {
      const { workspace, session } = await activateChurch(code, churchName);
      signIn(session, workspace);
      setCode("");
      setPassword("");
      setCreatedChurch(workspace);
    }
  }

  async function checkoutAction(mode: "start" | "code") {
    if (!connected || busy) return;
    if (!connectedUser) { go(1); return; }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "start") {
        const result = await invitationApi<{ checkoutUrl?: string; paymentReady?: boolean; workspaceId?: string }>(onboardingApi + "/start", { method: "POST", body: {} });
        if (result.workspaceId) { window.location.assign(connectedDashboardUrl(result.workspaceId)); return; }
        if (result.checkoutUrl) {
          const url = new URL(result.checkoutUrl);
          if (url.origin !== "https://sandbox-checkout.bachs.io" || url.username || url.password) {
            throw new Error("Bachs returned an unexpected sandbox link.");
          }
          window.location.assign(url.href);
          return;
        }
        if (!result.paymentReady) throw new Error("Couldn’t open sandbox checkout. Try again.");
      }
      const result = await invitationApi<{ code?: string; workspaceId?: string }>(onboardingApi + "/code", { method: "POST", body: {} });
      if (result.workspaceId) { window.location.assign(connectedDashboardUrl(result.workspaceId)); return; }
      if (!result.code) throw new Error("Couldn’t load your activation code. Try again.");
      setCode(result.code);
      setNotice("Payment verified. Your activation code is filled in below. Select Verify code to continue.");
      setCheckoutReturned(false);
      const url = new URL(window.location.href);
      url.searchParams.delete("sandbox_return");
      url.searchParams.delete("checkout_id");
      window.history.replaceState(window.history.state, "", url);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t check your sandbox payment.");
    } finally {
      setBusy(false);
    }
  }

  async function connectedAccount() {
    const address = email.trim();
    if (accountMode === "signup") {
      if (!displayName.trim()) throw new Error("Enter your name.");
      await invitationApi("/api/auth/sign-up/email", {
        method: "POST", body: { name: displayName.trim(), email: address, password, callbackURL: new URL("/login?sandbox_resume=1", window.location.origin).href },
      });
      setPassword("");
      setAccountMode("signin");
      setNotice("Check your inbox to verify your email, then sign in to continue.");
      return;
    }
    await invitationApi("/api/auth/sign-in/email", { method: "POST", body: { email: address, password } });
    const session = await invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session");
    if (!session?.user) throw new Error("Couldn’t open your sign-in session. Try signing in again.");
    setConnectedUser(session.user);
    setEmail(session.user.email);
    setPassword("");
    go(0);
    const config = await invitationApi<CheckoutConfig>("/api/activation/sandbox");
    setCheckout(config);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (connected && !preview) {
        if (step === 0) {
          if (!connectedUser) {
            setAccountMode("signin");
            go(1);
            return;
          }
          await invitationApi<{ valid: true }>(onboardingApi + "/verify", { method: "POST", body: { code: code.trim() } });
          go(2);
        } else if (step === 1) {
          await connectedAccount();
        } else if (step === 2) {
          go(3);
        } else {
          if (churchName.trim().length < 2) throw new Error("Enter a church name with at least two characters.");
          await createChurch();
        }
        return;
      }
      if (step === 0) {
        const accepted = await verifyPaidCode(code, email);
        if (!accepted) throw new Error("We couldn’t verify this code. Check the code and purchase email, then try again.");
        const { data } = await supabase!.auth.getUser();
        const matches = data.user?.email?.toLowerCase() === email.trim().toLowerCase() && Boolean(data.user?.email_confirmed_at);
        setConfirmedAccount(matches);
        go(matches ? 3 : 1);
      } else if (step < 3) {
        if (step === 1 && !displayName.trim()) throw new Error("Enter the name you want to use in Scribe Log.");
        go(step + 1);
      } else if (step === 3) {
        if (churchName.trim().length < 2) throw new Error("Enter a church name with at least two characters.");
        if (preview || confirmedAccount) {
          await createChurch();
        } else {
          const signedIn = await registerWorkspaceOwner({ email: email.trim(), password, displayName: displayName.trim(), responsibilities });
          if (signedIn) {
            setConfirmedAccount(true);
            await createChurch();
          } else go(4);
        }
      } else {
        if (!confirmedAccount) {
          const result = await signInWithSupabase(email.trim(), password);
          if (result.error || !result.data?.session) throw new Error(result.error?.message ?? "Confirm your email before continuing.");
          setConfirmedAccount(true);
        }
        await createChurch();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error: failure } = await supabase.auth.resend({
        type: "signup", email: email.trim(),
        options: { emailRedirectTo: new URL("/login", window.location.origin).href },
      });
      if (failure) throw failure;
      setNotice("Confirmation email sent.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not resend the email.");
    } finally {
      setBusy(false);
    }
  }

  const current = steps[step];
  const action = connected && !preview && step === 1
    ? accountMode === "signin" ? "Sign in" : "Create account"
    : ["Verify code", "Continue", "Continue", "Create church", "I’ve confirmed my email"][step];
  const title = connected && !preview && step === 1 && accountMode === "signin" ? "Sign in to your account" : current.title;
  const stepOrder = connected && !preview ? [1, 0, 2, 3] : [0, 1, 2, 3];
  const currentIndex = step === 4 ? 3 : connected && !connectedUser && step === 0 ? 0 : stepOrder.indexOf(step);

  if (createdChurch) {
    if (finishStep === "welcome") return <AccessTransition firstName={workspaceFirstName(createdChurch.administrator)} />;
    if (finishStep === "invite") return <InviteMembersStep workspace={createdChurch} preview={preview} connected={connected && !preview} onDone={() => {
      setFinishStep("welcome");
      if (connected && !preview) {
        markWorkspaceWelcome(createdChurch.code);
        window.setTimeout(() => window.location.replace(connectedDashboardUrl(createdChurch.code)), 900);
      } else {
        markWorkspaceWelcome(createdChurch.code);
        enterDashboard();
      }
    }} />;
    return <ChurchProfileStep workspace={createdChurch} preview={preview} onContinue={() => setFinishStep("invite")} />;
  }
  if (busy && step >= 3) return <AccessTransition message="Setting up your account, please wait…" />;

  return (
    <AccessLayout>
      <nav aria-label="Setup progress" className="mb-8">
        <ol className="flex items-center justify-between gap-2">
          {stepOrder.map((key, index) => { const item = steps[key]; return (
            <li key={item.short} aria-current={index === currentIndex ? "step" : undefined}
              className={`flex flex-1 flex-col gap-2 text-[11px] font-semibold sm:text-xs ${index <= currentIndex ? "text-[#e1bb72]" : "text-[#a4b2a8]"}`}>
              <span className={`h-1 rounded-full ${index <= currentIndex ? "bg-[#e1bb72]" : "bg-[#3b4b42]"}`} />
              {item.short}
            </li>
          ); })}
        </ol>
      </nav>
      <section className={accessPanelClass}>
        <div className="border-b border-white/10 p-5 sm:p-8">
          {step === 0 && <KeyRound className="mb-4 size-6 text-[#e1bb72]" />}
          <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-[#acbcb2]">{preview && step === 1 ? "Enter a display name for the local preview." : current.description}</p>
          {preview && <p className="mt-3 text-sm text-[#e1bb72]">Setup preview</p>}
        </div>
        <form onSubmit={submit} className="space-y-5 p-5 sm:p-8">
          {step === 0 && <>
            <div className="rounded-xl border border-[#3b5546] bg-[#1a3027] px-4 py-3">
              <p className="text-sm font-semibold text-[#eef3ed]">Setting up a new church?</p>
              <p className="mt-1 text-sm leading-5 text-[#acbcb2]">{connected ? "Only new church owners need to pay. Have an invitation code instead? Join your church without paying." : "This form is for people who already have an activation code. Online checkout isn’t open yet."}</p>
              {connected && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {(!connectedUser || (checkout?.enabled && checkout.codeOnboarding)) && <button type="button" disabled={busy} onClick={() => void checkoutAction("start")}
                  className="rounded-lg border border-[#947d48] bg-[#e1bb72]/10 px-3.5 py-2.5 text-sm font-semibold text-[#f3d58e] hover:bg-[#e1bb72]/20 disabled:opacity-60">
                  {connectedUser ? "Open sandbox checkout" : "Create an account to get started"}
                </button>}
                {!connectedUser && <button type="button" disabled={busy} onClick={() => { setAccountMode("signin"); go(1); }} className="text-sm text-[#e1bb72] underline">Sign in</button>}
                {!!connectedUser && (checkout?.enabled && checkout.codeOnboarding) && !code && <button type="button" disabled={busy} onClick={() => void checkoutAction("code")} className="text-sm text-[#e1bb72] underline">
                  {checkoutReturned ? "Verify sandbox payment and get code" : "Already paid? Get your code"}
                </button>}
                <a href="/invite" className="text-sm text-[#e1bb72] underline">I have an invitation code</a>
              </div>}
              {connected && (checkout?.enabled && checkout.codeOnboarding) && <p className="mt-2 text-xs text-[#acbcb2]">Sandbox only. No real payment is collected.</p>}
              {connected && connectedUser && checkout && !checkout.enabled && <p className="mt-2 text-xs text-[#acbcb2]">Sandbox checkout isn’t available for this account.</p>}
              {connected && checkout?.enabled && !checkout.codeOnboarding && <p className="mt-2 text-xs text-[#acbcb2]">Code-based checkout isn’t ready on staging yet.</p>}
              <a href="/pricing" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#947d48] bg-[#e1bb72]/10 px-3.5 text-sm font-semibold text-[#f3d58e] hover:bg-[#e1bb72]/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e1bb72]">
                View pricing <ArrowRight aria-hidden="true" className="size-3.5" />
              </a>
            </div>
            <AccessField label="Activation code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter the code you received" required maxLength={120} autoComplete="off" spellCheck={false} />
            {(!connected || connectedUser) && <AccessField label="Purchase email" type="email" value={email} readOnly={connected} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" maxLength={254} />}
          </>}
          {step === 1 && <>
            {(!connected || preview || accountMode === "signup") && <AccessField label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required autoComplete="name" maxLength={100} />}
            {connected && !preview && <AccessField label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" maxLength={254} />}
            {!preview && <AccessField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={connected && accountMode === "signin" ? "current-password" : "new-password"} minLength={connected && accountMode === "signin" ? undefined : 8} maxLength={72} />}
          </>}
          {step === 2 && <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-3 text-sm font-medium text-[#acbcb2]">Responsibilities (optional)</legend>
            {responsibilitiesList.map((role) => {
              const selected = responsibilities.includes(role);
              return <button key={role} type="button" aria-pressed={selected}
                onClick={() => setResponsibilities((items) => selected ? items.filter((item) => item !== role) : [...items, role])}
                className={`rounded-full border px-3 py-2 text-sm ${selected ? "border-[#e1bb72] bg-[#e1bb72]/10 text-[#f0ca80]" : "border-[#607167] text-[#dce5dd] hover:bg-white/10"}`}>{role}</button>;
            })}
          </fieldset>}
          {step === 3 && <AccessField label="Church name" value={churchName} onChange={(e) => setChurchName(e.target.value)} required minLength={2} maxLength={100} placeholder="e.g. Grace Community Church" />}
          {step === 4 && <p className="break-all text-sm text-[#e1bb72]">{email}</p>}
          {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
          {notice && <p role="status" className="text-sm text-[#d5e4da]">{notice}</p>}
          <button type="submit" disabled={busy} className={accessActionClass}>
            {busy ? <><LoaderCircle className="size-4 motion-safe:animate-spin" />Please wait…</> : <>{action}<ArrowRight className="size-4" /></>}
          </button>
          {connected && !preview && step === 1 && <button type="button" disabled={busy} onClick={() => { setAccountMode(accountMode === "signin" ? "signup" : "signin"); setPassword(""); setError(""); setNotice(""); }} className="text-sm text-[#e1bb72] underline">
            {accountMode === "signin" ? "Create an account instead" : "I already have an account"}
          </button>}
          {step > 0 && step < 4 && (!confirmedAccount || step !== 3) && <button type="button" onClick={() => { if (step === 1) setPreview(false); go(connected && !preview && step === 2 ? 0 : step - 1); }} disabled={busy} className="flex items-center gap-2 text-sm text-[#acbcb2] hover:text-white"><ArrowLeft className="size-4" />Back</button>}
          {step === 4 && <button type="button" onClick={resend} disabled={busy || confirmedAccount} className="text-sm text-[#e1bb72] hover:underline disabled:opacity-60">Resend confirmation email</button>}
        </form>
      </section>
      {step === 0 && !connected && <a href="/workspace-invitations" className="mt-6 block w-fit text-sm text-[#d8c194] underline underline-offset-4">Connected workspace portal</a>}
      {step === 0 && !connected && !isSupabaseConfigured && <button type="button" onClick={() => { setPreview(true); go(1); }} className="mt-6 text-sm text-[#d8c194] underline underline-offset-4">Preview onboarding without an account</button>}
    </AccessLayout>
  );
}
