import { MailCheck } from "lucide-react";
import { AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";

export function EmailVerificationNotice({ email, returning, onContinue }: { email: string; returning?: boolean; onContinue: () => void }) {
  return <AccessLayout returning={returning}>
    <section className={`${accessPanelClass} space-y-5 p-5 sm:p-8`}>
      <MailCheck aria-hidden="true" className="size-7 text-[#e1bb72]" />
      <div role="status" className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Check your email</h1>
        <p className="break-words text-sm leading-6 text-[#d5e4da]">We sent a verification link to <strong>{email}</strong>. Open the link to verify your account before signing in.</p>
        <p className="text-sm text-[#acbcb2]">Check your spam folder if you don’t see it in your inbox.</p>
      </div>
      <button type="button" className={accessActionClass} onClick={onContinue}>Continue to sign in</button>
    </section>
  </AccessLayout>;
}
