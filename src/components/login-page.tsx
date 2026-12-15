import { useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, KeyRound, Landmark, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Button } from "./ui/button";
import { ScribeMark } from "./brand-mark";
import { getAuthenticatedWorkspaces, isSupabaseConfigured, sendPasswordRecovery, signInWithSupabase } from "@/lib/supabase";
import { levelSlug, parseWorkspaceLevel, workspaces, type WorkspaceLevel } from "@/lib/data";
import { useAppStore } from "@/store/app-store";

export function LoginPage() {
  const signInToStore = useAppStore((state) => state.signIn);
  const [level, setLevel] = useState<WorkspaceLevel>(() => parseWorkspaceLevel(typeof window === "undefined" ? undefined : new URLSearchParams(window.location.search).get("level") ?? undefined) ?? "Headquarters");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fac, setFac] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");

  const useDemoAccess = () => {
    const selected = workspaces.find((workspace) => workspace.level === level) ?? workspaces[0];
    setEmail(selected.email);
    setPassword("scribelog");
    setFac(selected.code);
    setAuthError("");
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setAuthError("");
    try {
      const expectedWorkspace = workspaces.find((workspace) => workspace.level === level) ?? workspaces[0];
      const result = await signInWithSupabase(email, password);
      if (result.error) {
        setAuthError(result.error.message);
        return;
      }
      if (result.configured) {
        const membershipResult = await getAuthenticatedWorkspaces();
        if (membershipResult.error) {
          setAuthError(membershipResult.error.message);
          return;
        }
        const code = fac.trim().toLowerCase();
        const accessibleWorkspace = code
          ? membershipResult.workspaces.find((item) => [item.code, item.authorizationCode].some((value) => value?.toLowerCase() === code))
          : membershipResult.workspaces[0];
        if (!accessibleWorkspace || !result.data?.user) {
          setAuthError("No matching workspace was found for this account.");
          return;
        }
        signInToStore({ userId: result.data.user.id, email: result.data.user.email ?? email, administrator: accessibleWorkspace.administrator, role: accessibleWorkspace.role, workspaces: membershipResult.workspaces }, accessibleWorkspace);
      } else {
        if (email.toLowerCase() !== expectedWorkspace.email || password !== "scribelog" || fac.trim().toUpperCase() !== expectedWorkspace.code) {
          setAuthError(`Use the ${level} demo details, or choose “Load ${level} demo” below.`);
          return;
        }
        signInToStore({ userId: `demo-${levelSlug(level)}`, email, administrator: expectedWorkspace.administrator, role: expectedWorkspace.role, workspaces: [expectedWorkspace] }, expectedWorkspace);
      }
      window.location.assign(result.configured ? "/dashboard" : `/workspace/${levelSlug(level)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const recoverPassword = async () => {
    setAuthError("");
    if (!email) {
      setAuthError("Enter your email address first.");
      return;
    }
    const result = await sendPasswordRecovery(email);
    if (result.error) {
      setAuthError(result.error.message);
      return;
    }
    setRecoverySent(true);
  };

  return (
    <main className="min-h-[100dvh] bg-white">
      <div className="grid min-h-[100dvh] w-full overflow-hidden bg-white lg:grid-cols-[0.9fr_1.1fr]">
        <section className="order-2 flex items-center px-5 py-8 sm:px-10 sm:py-12 lg:order-1 lg:px-[clamp(56px,7vw,144px)] lg:py-12">
          <div className="mx-auto w-full max-w-[460px]">
            <div className="mb-8 hidden items-center gap-3 lg:flex">
              <BrandMark />
              <div><div className="font-display text-lg font-semibold text-[#173f35]">Scribe Log</div><div className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#8a968f]">Church workspace</div></div>
            </div>

            <div className="mb-7">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--brand)]"><span className="h-px w-6 bg-[var(--brand)]" /> Secure access</div>
              <h1 className="font-display text-[30px] font-semibold tracking-[-0.045em] text-[#17271f] sm:text-[36px]">Welcome back.</h1>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#738078]">Sign in to manage your church records, people, finances and ministry operations.</p>
            </div>

            <form onSubmit={signIn} className="space-y-4">
              {!isSupabaseConfigured && <fieldset>
                <legend className="mb-2 text-xs font-bold text-[#4f5e56]">Choose a workspace</legend>
                <div className="grid grid-cols-2 gap-2">
                  {workspaces.map((item) => <button key={item.level} type="button" aria-pressed={level === item.level} onClick={() => { setLevel(item.level); setEmail(""); setPassword(""); setFac(""); setAuthError(""); }} className={`rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold transition ${level === item.level ? "border-[var(--brand)] bg-[var(--brand)] text-white shadow-sm" : "border-[#d8e0da] bg-[#f9faf9] text-[#65736b] hover:border-[var(--brand)]/40"}`}><Landmark className="mx-auto mb-1 size-4" />{item.level}</button>)}
                </div>
              </fieldset>}
              <LoginField label="Email or username" icon={Mail} type="email" value={email} onChange={setEmail} placeholder="admin@church.org" autoComplete="username" />
              <div className="block">
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold text-[#4f5e56]">Password</label>
                <span className="relative block"><LockKeyhole className="absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-[#8b9790]" /><input id="login-password" required type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" className="h-12 w-full rounded-xl border border-[#d8e0da] bg-[#f9faf9] pl-11 pr-11 text-sm outline-none transition placeholder:text-[#a8b0ab] focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /><button type="button" onClick={() => setShowPassword((current) => !current)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#89958e] hover:bg-[#edf2ee]" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span>
              </div>
              <LoginField label="Workspace authorisation code" hint={isSupabaseConfigured ? "Optional" : "Identifies the church unit"} icon={KeyRound} value={fac} onChange={setFac} placeholder="SL-XX-0000" autoComplete="off" required={!isSupabaseConfigured} />

              <div className="flex items-center justify-between gap-3 py-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#68766e]"><input type="checkbox" defaultChecked className="size-4 rounded accent-[var(--brand)]" />Keep me signed in</label>
                <button type="button" onClick={recoverPassword} className="text-xs font-bold text-[var(--brand)] hover:underline">Forgot password?</button>
              </div>
              {recoverySent && <div role="status" className="flex items-start gap-2 rounded-xl bg-[var(--brand-soft)] px-3 py-2.5 text-xs leading-5 text-[var(--brand)]"><Check className="mt-0.5 size-4 shrink-0" />{isSupabaseConfigured ? "Recovery instructions have been sent to your email." : "Recovery is ready and will send after Supabase is connected."}</div>}
              {authError && <div role="alert" className="rounded-xl bg-[#f8e9e6] px-3 py-2.5 text-xs leading-5 text-[#a44e40]">{authError}</div>}

              <Button type="submit" disabled={submitting} className="h-12 w-full text-[15px]">{submitting ? "Signing in…" : "Sign in to Scribe Log"} {!submitting && <ArrowRight className="size-4" />}</Button>
              {!isSupabaseConfigured && <button type="button" onClick={useDemoAccess} className="w-full rounded-xl border border-[#d8e0da] bg-white py-3 text-sm font-semibold text-[#4c5b53] transition hover:border-[var(--brand)]/35 hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]">Load {level} demo</button>}
            </form>

            <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-[#8b958f]"><ShieldCheck className="size-4 text-[var(--brand)]" />Protected church records · Role-based access</div>
          </div>
        </section>

        <aside className="relative order-1 min-h-[360px] overflow-hidden bg-[#173f35] px-6 py-7 text-white sm:min-h-[400px] sm:px-10 lg:order-2 lg:min-h-[100dvh] lg:px-[clamp(56px,6vw,120px)] lg:py-14">
          <div className="absolute -right-24 -top-28 size-[420px] rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-12 size-[300px] rounded-full border border-white/10" />
          <div className="absolute bottom-[-180px] left-[-120px] size-[440px] rounded-full bg-[#23654f] opacity-55" />
          <div className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:24px_24px]" />

          <div className="relative z-10 flex items-center gap-3 lg:hidden"><BrandMark inverse /><div><div className="font-display text-lg font-semibold">Scribe Log</div><div className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">Church workspace</div></div></div>

          <div className="relative z-10 mt-24 flex flex-col sm:mt-28 lg:mt-0 lg:h-full lg:justify-between">
            <div className="hidden lg:block"><BrandSeal /></div>
            <div className="max-w-[470px] pb-1 lg:pb-6">
              <div className="mb-4 hidden size-12 place-items-center rounded-2xl bg-white/10 text-[#efca7d] lg:grid"><ShieldCheck className="size-6" /></div>
              <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-3xl lg:text-[40px]">One faithful record.<br /><span className="text-[#e5c36f]">Every church unit.</span></h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-white/62 lg:mt-5 lg:text-[15px] lg:leading-7">Start with headquarters and branches, then name and arrange every level to match the way your church is organised.</p>
              <div className="mt-6 hidden grid-cols-3 gap-3 lg:grid">
                {["People", "Finance", "Ministry"].map((label) => <div key={label} className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-3 text-xs font-semibold text-white/70">{label}</div>)}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function LoginField({ label, hint, icon: Icon, value, onChange, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & { label: string; hint?: string; icon: typeof Mail; value: string; onChange: (value: string) => void }) {
  return <label className="block"><span className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold text-[#4f5e56]"><span>{label}</span>{hint && <small className="font-normal text-[#98a29c]">{hint}</small>}</span><span className="relative block"><Icon className="absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-[#8b9790]" /><input value={value} onChange={(event) => onChange(event.target.value)} {...props} className="h-12 w-full rounded-xl border border-[#d8e0da] bg-[#f9faf9] pl-11 pr-3 text-sm outline-none transition placeholder:text-[#a8b0ab] focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /></span></label>;
}

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return <ScribeMark inverse={inverse} className="size-11 shrink-0" />;
}

function BrandSeal() {
  return <div className="relative grid size-28 place-items-center rounded-full border border-white/15 bg-white/[0.06]"><ScribeMark inverse className="size-20" /><span className="absolute bottom-0 rounded-full bg-[#d8aa58] px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.16em] text-[#173f35]">Scribe Log</span></div>;
}
