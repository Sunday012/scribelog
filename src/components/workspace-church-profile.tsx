import { createContext, useContext, useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Building2, ChevronRight, ImagePlus } from "lucide-react";
import { loadChurchProfile, prepareChurchLogo, saveChurchProfile, type ChurchProfile } from "@/lib/church-profile";
import type { WorkspaceIdentity } from "@/lib/data";
import { cn } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAppStore } from "@/store/app-store";
import { Button } from "./ui/button";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "./ui/sheet";

const emptyProfile: ChurchProfile = { contactEmail: "", phone: "", address: "", website: "", logoDataUrl: null };
type ProfileState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; profile: ChurchProfile | null };

function useLoadWorkspaceProfile(workspace: WorkspaceIdentity) {
  const preview = workspace.code.startsWith("preview-");
  const connected = useAppStore((state) => state.authSession?.provider === "connected");
  const cloud = !preview && (isSupabaseConfigured || connected);
  const local = useAppStore((state) => state.previewChurchProfiles[workspace.code]);
  const setLocal = useAppStore((state) => state.setPreviewChurchProfile);
  const [remote, setRemote] = useState<ProfileState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const canEdit = (cloud || preview) && ["owner", "admin"].includes(workspace.role);

  useEffect(() => {
    if (!cloud) return;
    let current = true;
    loadChurchProfile(workspace.code).then(
      (profile) => { if (current) setRemote({ status: "ready", profile }); },
      () => { if (current) setRemote({ status: "error" }); },
    );
    return () => { current = false; };
  }, [cloud, workspace.code, attempt]);

  const save = async (profile: ChurchProfile) => {
    if (!canEdit) return;
    if (preview) setLocal(workspace.code, profile);
    else {
      await saveChurchProfile(workspace.code, profile);
      setRemote({ status: "ready", profile });
    }
  };
  const retry = () => {
    setRemote({ status: "loading" });
    setAttempt((n) => n + 1);
  };

  const state: ProfileState = cloud ? remote : { status: "ready", profile: preview ? local ?? null : null };
  return { state, canEdit, save, retry };
}

const WorkspaceProfileContext = createContext<ReturnType<typeof useLoadWorkspaceProfile> | null>(null);

export function WorkspaceProfileProvider({ workspace, children }: { workspace: WorkspaceIdentity; children: ReactNode }) {
  const profile = useLoadWorkspaceProfile(workspace);
  return <WorkspaceProfileContext.Provider value={profile}>{children}</WorkspaceProfileContext.Provider>;
}

export function useWorkspaceProfile() {
  const profile = useContext(WorkspaceProfileContext);
  if (!profile) throw new Error("Workspace profile is only available in the workspace.");
  return profile;
}

export function ChurchSummary({ workspace }: { workspace: WorkspaceIdentity }) {
  const { state } = useWorkspaceProfile();
  const profile = state.status === "ready" ? state.profile : null;
  const initials = workspace.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const facts = [
    { label: "Address", value: profile?.address },
    { label: "Email", value: profile?.contactEmail },
    { label: "Phone", value: profile?.phone },
    { label: "Website", value: profile?.website.replace(/^https?:\/\//i, "").replace(/\/$/, "") },
  ].filter(({ value }) => Boolean(value));

  return (
    <section aria-label="Church information" className="panel flex flex-col overflow-hidden xl:flex-row xl:items-stretch">
      <div className="flex min-w-0 items-center gap-3 px-4 py-4 sm:px-5 xl:w-1/4 xl:min-w-48 xl:shrink-0">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--brand)] text-sm font-semibold text-white">
          {profile?.logoDataUrl ? <img src={profile.logoDataUrl} alt="" className="size-full bg-white object-contain" /> : initials || <Building2 className="size-5" />}
        </span>
        <h2 className="min-w-0 break-words text-lg font-semibold leading-tight text-[#16271f]">{workspace.name}</h2>
      </div>
      {facts.length ? (
        <dl className="grid min-w-0 flex-1 grid-cols-1 gap-y-3 border-t border-[#e3e9e5] px-4 py-4 sm:grid-cols-2 sm:px-5 xl:flex xl:items-stretch xl:gap-0 xl:border-t-0 xl:px-0">
          {facts.map(({ label, value }) => (
            <div key={label} className={cn("min-w-0 xl:border-l xl:border-[#e3e9e5] xl:px-4 2xl:px-5", label === "Address" ? "xl:flex-[1.35]" : "xl:flex-1")}>
              <dt className="text-xs text-[#65736b]">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium leading-5 text-[#24352c] [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p role="status" className="self-stretch border-t border-[#e3e9e5] px-4 py-4 text-sm text-[#65736b] sm:px-5 xl:my-4 xl:flex xl:items-center xl:border-l xl:border-t-0 xl:py-0">
          {state.status === "loading" ? "Loading church details…" : state.status === "error" ? "Church details are unavailable." : "No church details added yet."}
        </p>
      )}
    </section>
  );
}

export function GeneralInformation({ workspace }: { workspace: WorkspaceIdentity }) {
  const { state, canEdit, save, retry } = useWorkspaceProfile();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (saving) return;
      if (next) setNotice("");
      setOpen(next);
    }}>
      <SheetTrigger asChild>
        <button type="button" className="panel flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:border-[var(--brand)]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] sm:px-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]"><Building2 aria-hidden className="size-4" /></span>
          <span className="min-w-0 flex-1 text-sm font-semibold text-[#24352c]">General information</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-[var(--brand)]" />
        </button>
      </SheetTrigger>
      <span className="sr-only" role="status">{notice}</span>
      <SheetContent title="General information" closeDisabled={saving}>
        {open && (state.status === "ready" ? (
          <ChurchProfileForm
            initialProfile={state.profile ?? emptyProfile}
            churchName={workspace.name}
            canEdit={canEdit}
            onSave={async (draft) => {
              setSaving(true);
              try {
                await save(draft);
                setNotice("Church information saved.");
                setOpen(false);
              } finally {
                setSaving(false);
              }
            }}
          />
        ) : state.status === "loading" ? (
          <p role="status" className="p-5 text-sm text-[#65736b]">Loading church details…</p>
        ) : (
          <div className="space-y-3 p-5">
            <p role="alert" className="text-sm text-[#9b3f31]">Couldn’t load the church details.</p>
            <Button type="button" variant="outline" onClick={retry}>Try again</Button>
          </div>
        ))}
      </SheetContent>
    </Sheet>
  );
}

const fieldClass = "mt-1 block min-h-10 w-full rounded-xl border border-[#dbe2dd] bg-white px-3 py-2 text-sm text-[#24352c] outline-none focus-visible:border-[var(--brand)] focus-visible:ring-2 focus-visible:ring-[var(--brand)]/20";

function ChurchProfileForm({ initialProfile, churchName, canEdit, onSave }: {
  initialProfile: ChurchProfile;
  churchName: string;
  canEdit: boolean;
  onSave: (profile: ChurchProfile) => Promise<void>;
}) {
  const [draft, setDraft] = useState(initialProfile);
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fields = [
    { key: "address", label: "Church address", type: "text", autoComplete: "street-address", maxLength: 300 },
    { key: "contactEmail", label: "Church email", type: "email", autoComplete: "email", maxLength: 254 },
    { key: "phone", label: "Church phone number", type: "tel", autoComplete: "tel", maxLength: 40 },
    { key: "website", label: "Website", type: "url", autoComplete: "url", maxLength: 300 },
  ] as const;

  async function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !canEdit || busy || preparing) return;
    setPreparing(true);
    setError("");
    try {
      const logoDataUrl = await prepareChurchLogo(file);
      setDraft((value) => ({ ...value, logoDataUrl }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t prepare this image.");
    } finally {
      setPreparing(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || busy || preparing) return;
    const result = {
      address: draft.address.trim(), contactEmail: draft.contactEmail.trim(), phone: draft.phone.trim(),
      website: draft.website.trim(), logoDataUrl: draft.logoDataUrl,
    };
    if (result.website && !/^https?:\/\//i.test(result.website)) {
      setError("Enter a website beginning with https:// or http://.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave(result);
    } catch {
      setError("Couldn’t save the church details. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e3e9e5] bg-[var(--brand-soft)] text-[var(--brand)]">
            {draft.logoDataUrl ? <img src={draft.logoDataUrl} alt="Church logo" className="size-full bg-white object-contain" /> : <ImagePlus aria-hidden className="size-5" />}
          </span>
          {canEdit && <label className="min-w-40 flex-1 text-sm font-medium text-[#24352c]">
            Church logo
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || preparing} onChange={chooseLogo}
              className="mt-1 block w-full min-w-0 text-xs text-[#65736b] file:mr-2 file:rounded-lg file:border-0 file:bg-[var(--brand-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--brand)]" />
          </label>}
          {canEdit && draft.logoDataUrl && <Button type="button" variant="ghost" size="sm" disabled={busy || preparing} onClick={() => setDraft((value) => ({ ...value, logoDataUrl: null }))}>Remove logo</Button>}
        </div>
        <label className="block text-sm font-medium text-[#24352c]">
          Church name
          <input className={fieldClass} value={churchName} readOnly />
        </label>
        {fields.map(({ key, label, type, autoComplete, maxLength }) => (
          <label key={key} className="block text-sm font-medium text-[#24352c]">
            {label}
            <input type={type} autoComplete={autoComplete} maxLength={maxLength} value={draft[key]} readOnly={!canEdit} disabled={busy}
              onChange={(event) => {
                const next = event.currentTarget.value;
                setDraft((value) => ({ ...value, [key]: next }));
              }} className={fieldClass} />
          </label>
        ))}
        {preparing && <p role="status" className="text-sm text-[#65736b]">Preparing image…</p>}
        {error && <p role="alert" className="text-sm text-[#9b3f31]">{error}</p>}
      </div>
      <footer className="flex shrink-0 justify-end gap-2 border-t border-[#e3e9e5] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        <SheetClose asChild><Button type="button" variant="outline" disabled={busy}>{canEdit ? "Cancel" : "Close"}</Button></SheetClose>
        {canEdit && <Button type="submit" disabled={busy || preparing}>{busy ? "Saving…" : "Save changes"}</Button>}
      </footer>
    </form>
  );
}
