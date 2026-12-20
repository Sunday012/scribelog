import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Church, UsersRound } from "lucide-react";
import { ScribeMark } from "@/components/brand-mark";
import { connectedDashboardUrl } from "@/lib/connected-workspace";
import { invitationApi, type InvitationUser } from "@/lib/invitation-api";

const sandboxPricing = import.meta.env.VITE_SCRIBELOG_CONNECTED_ONBOARDING === "true";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({ meta: [
    { title: "Pricing — Scribe Log" },
    { name: "description", content: "Set up a Scribe Log workspace for your church, or join one with an invitation." },
  ] }),
});

const features = [
  "Keep track of members, staff, and roles.",
  "Organise income, expenses, and reports.",
  "Keep meeting minutes, documents, and church records in one place.",
  "Track church assets across units.",
];

const inviteSteps = [
  "Ask a church admin for an invitation code.",
  "Enter the code, then sign in or create an account.",
  "Join with the access your church admin assigned you.",
];

function PricingPage() {
  const [choice, setChoice] = useState<"create" | "join">("create");
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const joining = choice === "join";
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e5c582]";
  const pill = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${focus}`;
  const primary = `${pill} w-full border-[#f1f3ee] bg-[#f1f3ee] text-[#16231c] hover:bg-[#e0e8db] disabled:opacity-60`;
  const secondary = `${pill} w-full border-[#415048] text-[#e9eee7] hover:bg-[#26392e]`;
  const card = "flex flex-col rounded-[20px] border border-[#37473d] bg-[#17241d] p-5 sm:p-8";
  async function openCheckout() {
    if (!sandboxPricing || checkingOut) return;
    setCheckingOut(true);
    setCheckoutError("");
    try {
      const session = await invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session");
      if (!session?.user) { window.location.assign("/login?sandbox_checkout=1"); return; }
      const config = await invitationApi<{ enabled: boolean; codeOnboarding?: boolean }>("/api/activation/sandbox");
      if (!config.enabled) throw new Error("Sandbox checkout is only available to approved, verified staging accounts.");
      if (!config.codeOnboarding) throw new Error("The staging backend update isn’t deployed yet. Check back after it’s deployed.");
      const result = await invitationApi<{ checkoutUrl?: string; paymentReady?: boolean; workspaceId?: string }>("/api/activation/sandbox/onboarding/start", { method: "POST", body: {} });
      if (result.workspaceId) { window.location.assign(connectedDashboardUrl(result.workspaceId)); return; }
      if (result.paymentReady) { window.location.assign("/login?sandbox_return=1"); return; }
      if (!result.checkoutUrl) throw new Error("Couldn’t open sandbox checkout. Try again.");
      const url = new URL(result.checkoutUrl);
      if (url.origin !== "https://sandbox-checkout.bachs.io" || url.username || url.password) {
        throw new Error("Bachs returned an unexpected sandbox link.");
      }
      window.location.assign(url.href);
    } catch (failure) {
      setCheckoutError(failure instanceof Error ? failure.message : "Couldn’t open sandbox checkout. Try again.");
    } finally {
      setCheckingOut(false);
    }
  }

  return <div className="min-h-screen bg-[#101a15] text-[#f2f5ef]">
    <header className="border-b border-white/[0.07]">
      <div className="mx-auto flex min-h-[70px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link to="/" className={`inline-flex items-center gap-2.5 rounded-lg font-semibold ${focus}`}>
          <span className="grid size-9 place-items-center rounded-[11px] border border-[#365347] bg-[#1e4235]"><ScribeMark inverse className="size-6" /></span>
          Scribe Log
        </Link>
        <Link to="/" className={`${pill} min-h-10 border-[#35453b] text-[#dde6db] hover:bg-[#24372b]`}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to home
        </Link>
      </div>
    </header>
    <main className="mx-auto max-w-5xl px-4 pb-20 sm:px-8">
      <div className="mx-auto max-w-2xl pb-9 pt-14 text-center sm:pb-12 sm:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ddc184]">Scribe Log</p>
        <h1 className="mt-4 font-display text-5xl font-semibold tracking-[-0.05em] sm:mt-5 sm:text-7xl">Pricing</h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-7 text-[#bfcfc1] sm:mt-6">Set up one workspace for your church, or join an existing one with an invitation.</p>
      </div>
      <div role="group" aria-label="Choose how to use Scribe Log" className="mx-auto mb-6 grid max-w-[480px] grid-cols-2 gap-1 rounded-[17px] border border-[#415048] bg-[#223128] p-1.5 sm:mb-8">
        {([
          ["create", Church, "Set up a church"],
          ["join", UsersRound, "Join a church"],
        ] as const).map(([value, Icon, label]) => (
          <button type="button" key={value} aria-pressed={choice === value} onClick={() => { setCheckoutError(""); setChoice(value); }}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold ${focus} ${choice === value ? "bg-[#101a15] text-[#f2f5ef]" : "text-[#bfcfc1] hover:text-white"}`}>
            <Icon aria-hidden="true" className="size-4 shrink-0" />{label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
        <section className={card} aria-labelledby="pricing-offer">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="pricing-offer" className="font-display text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{joining ? "Join a church" : "Church workspace"}</h2>
            {!joining && <span className="rounded-full border border-[#605234] bg-[#302b1f] px-2.5 py-1 text-xs font-medium text-[#edd39b]">{sandboxPricing ? "Sandbox only" : "Coming soon"}</span>}
          </div>
          <p className="mt-2 text-sm leading-6 text-[#bccbbe]">{joining ? "For people invited to a church that already uses Scribe Log." : "For church owners setting up a new workspace."}</p>
          <p className="mb-5 mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <strong className="font-display text-4xl font-semibold tracking-tight">{joining ? "No payment" : "₦10,000"}</strong>
            {!joining && <span className="text-sm text-[#b7c7ba]">{sandboxPricing ? "Simulated price" : "Provisional price"}</span>}
          </p>
          {joining ? <Link to="/invite" className={primary}>Enter invitation code <ArrowRight aria-hidden="true" className="size-4" /></Link> : <>
            {sandboxPricing && <button type="button" onClick={() => void openCheckout()} disabled={checkingOut} className={primary}>
              {checkingOut ? "Opening checkout…" : "Pay in sandbox"} <ArrowRight aria-hidden="true" className="size-4" />
            </button>}
            <Link to="/login" className={sandboxPricing ? `mt-3 ${secondary}` : primary}>
              I already have an activation code <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </>}
          {!joining && <p className="mt-4 text-sm leading-6 text-[#b7c7ba]">{sandboxPricing ? "Use a verified staging account and Bachs test details. No real money moves." : "Online checkout isn’t open yet."}</p>}
          {!joining && checkoutError && <p role="alert" className="mt-3 rounded-lg border border-[#69443d] bg-[#30211e] p-3 text-sm text-[#ffdcd3]">{checkoutError}</p>}
        </section>
        <section className={card} aria-labelledby="pricing-details">
          <h2 id="pricing-details" className="font-display text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{joining ? "How invitations work" : "What’s included"}</h2>
          <p className="mt-2 text-sm leading-6 text-[#bccbbe]">{joining ? "An invitation is separate from a paid activation code." : "Keep your main branch and local units together without losing each unit’s own records."}</p>
          <ul className="mt-5 space-y-3 border-t border-[#37473d] pt-5">
            {(joining ? inviteSteps : features).map(item => <li key={item} className="flex items-start gap-3 text-sm leading-6 text-[#e2ebe0]">
              <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#a7d3b7]" />{item}
            </li>)}
          </ul>
        </section>
      </div>
    </main>
  </div>;
}
