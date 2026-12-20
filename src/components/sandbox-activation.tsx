import { useEffect, useState, type FormEvent } from "react";
import { Button } from "./ui/button";
import { invitationApi } from "@/lib/invitation-api";

type Config = { enabled: boolean; amount?: string; currency?: string };

export function SandboxActivation({ onActivated }: { onActivated: (id: string) => Promise<void> }) {
  const [config, setConfig] = useState<Config>();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    void invitationApi<Config>("/api/activation/sandbox").then((data) => { if (current) setConfig(data); }).catch(() => {
      // Deploying the UI before the backend must not break workspace invitations.
    });
    return () => { current = false; };
  }, []);

  async function run(mode: "start" | "finish") {
    if (busy || !config?.enabled) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await invitationApi<{ checkoutUrl?: string; workspaceId?: string }>(
        `/api/activation/sandbox/${mode}`, { method: "POST", body: mode === "start" ? { churchName: name.trim() } : {} },
      );
      if (result.workspaceId) {
        await onActivated(result.workspaceId);
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
        setStatus("Sandbox payment verified. Your workspace is ready.");
      } else if (result.checkoutUrl && mode === "start") {
        const url = new URL(result.checkoutUrl);
        if (url.origin !== "https://sandbox-checkout.bachs.io" || url.username || url.password) throw new Error("Unexpected checkout link.");
        window.location.assign(url.href);
      } else throw new Error("Checkout is temporarily unavailable.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not finish sandbox checkout.");
    } finally { setBusy(false); }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run("start");
  }

  if (!config?.enabled) return null;
  return <section aria-label="Bachs sandbox activation" className="panel space-y-3 p-5 sm:p-6">
    <h2 className="font-semibold">Create a test workspace</h2>
    <p className="text-sm text-[#65736b]">Bachs sandbox only. {config.currency} {config.amount} is a simulated amount, not Scribe Log pricing.</p>
    <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={start}>
      <label className="flex-1 text-sm font-medium" htmlFor="sandbox-church-name">Church name
        <input id="sandbox-church-name" className="mt-1 block h-11 w-full rounded-lg border border-[#dbe3dd] px-3"
          required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <Button type="submit" disabled={busy || name.trim().length < 2}>{busy ? "Please wait…" : "Open sandbox checkout"}</Button>
    </form>
    <Button type="button" variant="outline" disabled={busy} onClick={() => void run("finish")}>Verify sandbox payment</Button>
    {status && <p role="status" className="text-sm font-semibold text-[var(--brand)]">{status}</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>;
}
