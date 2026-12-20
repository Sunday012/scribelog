import { toast } from "sonner";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, ImagePlus } from "lucide-react";
import { AccessField, AccessLayout, accessActionClass, accessPanelClass } from "./access-layout";
import { prepareChurchLogo, saveChurchProfile, type ChurchProfile } from "@/lib/church-profile";
import type { WorkspaceIdentity } from "@/lib/data";
import { useAppStore } from "@/store/app-store";

export function ChurchProfileStep({ workspace, preview, onContinue }: { workspace: WorkspaceIdentity; preview: boolean; onContinue: (saved?: boolean) => void }) {
  const putPreview = useAppStore((state) => state.setPreviewChurchProfile);
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setPreparing(true);
    setError("");
    try {
      setLogoDataUrl(await prepareChurchLogo(file));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not read this picture.");
    } finally {
      setPreparing(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || preparing) return;
    setError("");
    setSaving(true);
    try {
      const profile: ChurchProfile = {
        contactEmail: contactEmail.trim(), phone: phone.trim(), address: address.trim(),
        website: website.trim(), logoDataUrl,
      };
      if (profile.website && !/^https?:\/\//i.test(profile.website)) {
        throw new Error("Enter a website beginning with https:// or http://.");
      }
      if (preview) putPreview(workspace.code, profile);
      else await saveChurchProfile(workspace.code, profile);
      onContinue(true);
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not save the church profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AccessLayout>
      <section aria-labelledby="church-profile-title" className={accessPanelClass}>
        <div className="border-b border-white/10 p-5 sm:p-8">
          <p className="mb-2 text-sm font-medium text-[#e1bb72]">{workspace.name}</p>
          <h1 id="church-profile-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Set up your church profile</h1>
          <p className="mt-2 text-sm leading-6 text-[#acbcb2]">Add a picture or logo and the contact details your team should use. All fields are optional.</p>
        </div>
        <form onSubmit={save} className="space-y-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#3c5047] bg-[#14231d] text-[#e1bb72]">
              {logoDataUrl ? <img src={logoDataUrl} alt="Church logo preview" className="size-full object-contain" /> : <ImagePlus aria-hidden className="size-6" />}
            </span>
            <label className="min-w-0 flex-1 text-sm text-[#dce5dd]">
              <span className="mb-1 block font-medium">Picture or logo</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} disabled={preparing || saving}
                className="block w-full min-w-0 text-xs text-[#acbcb2] file:mr-2 file:rounded-lg file:border-0 file:bg-[#263c31] file:px-3 file:py-2 file:text-xs file:text-[#f3f6f3]" />
              <span className="mt-1 block text-xs text-[#acbcb2]">{preparing ? "Preparing image…" : "JPG, PNG or WebP, up to 5 MB."}</span>
            </label>
            {logoDataUrl && <button type="button" disabled={saving || preparing} onClick={() => setLogoDataUrl(null)} className="text-sm text-[#e1bb72] hover:underline">Remove</button>}
          </div>
          <AccessField label="Church email" type="email" autoComplete="email" maxLength={254} value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} />
          <AccessField label="Church phone number" type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} />
          <AccessField label="Church address" autoComplete="street-address" maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} />
          <AccessField label="Website" type="url" autoComplete="url" placeholder="https://example.org" maxLength={300} value={website} onChange={(event) => setWebsite(event.target.value)} />
          {error && <p role="alert" className="rounded-lg bg-[#592b26] p-3 text-sm text-[#ffe3da]">{error}</p>}
          <button type="submit" disabled={saving || preparing} className={accessActionClass}>
            {saving ? "Saving…" : "Save and continue"}<ArrowRight aria-hidden className="size-4" />
          </button>
          <button type="button" disabled={saving || preparing} onClick={() => onContinue()} className="text-sm text-[#e1bb72] hover:underline">Skip for now</button>
        </form>
      </section>
    </AccessLayout>
  );
}
