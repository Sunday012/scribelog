import { useState, type FormEvent } from "react";
import { AccessField, accessActionClass } from "./access-layout";
import { supabase } from "@/lib/supabase";

export function PhoneSignIn({ createAccount = false, onVerified }: {
  createAccount?: boolean;
  onVerified: () => Promise<void>;
}) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    try {
      if (sentTo) {
        const { error: failure } = await supabase.auth.verifyOtp({ phone: sentTo, token: smsCode.trim(), type: "sms" });
        if (failure) throw failure;
        await onVerified();
        return;
      }
      const number = phone.trim().replace(/[ ()-]/g, "");
      if (!/^\+[1-9]\d{7,14}$/.test(number)) throw new Error("Enter your phone number with its country code, for example +234.");
      if (createAccount && !name.trim()) throw new Error("Enter your name.");
      const { error: failure } = await supabase.auth.signInWithOtp({
        phone: number,
        options: { shouldCreateUser: createAccount, data: createAccount ? { full_name: name.trim() } : undefined },
      });
      if (failure) throw failure;
      setSentTo(number);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Phone sign-in is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-4 p-5 sm:p-8">
    {!sentTo && createAccount && <AccessField label="Your name" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />}
    {!sentTo && <AccessField label="Phone number with country code" type="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} />}
    {sentTo && <>
      <p role="status" className="text-sm text-[#acbcb2]">Enter the SMS verification code sent to {sentTo}.</p>
      <AccessField label="SMS verification code" autoComplete="one-time-code" inputMode="numeric" required value={smsCode} onChange={(event) => setSmsCode(event.target.value)} />
    </>}
    {error && <p role="alert" className="text-sm text-[#ffe3da]">{error}</p>}
    <button type="submit" disabled={busy} className={accessActionClass}>{busy ? "Please wait…" : sentTo ? "Verify phone number" : "Send SMS code"}</button>
    {sentTo && <button type="button" disabled={busy} className="text-sm text-[#e1bb72] hover:underline" onClick={() => { setSentTo(""); setSmsCode(""); setError(""); }}>Change number or request a new SMS code</button>}
  </form>;
}
