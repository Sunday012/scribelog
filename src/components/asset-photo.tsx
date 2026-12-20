import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { isAssetPhoto, loadAssetPhoto, prepareAssetPhoto } from "@/lib/asset-photos";
import type { ModuleRecord } from "@/lib/workflows";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";

function usePhotoUrl(photo: Blob | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!photo) { setUrl(""); return; }
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);
  return photo ? url : "";
}

export function AssetPhotoField({ photo, onPhoto, onPreparing, disabled }: {
  photo: Blob | null;
  onPhoto: (photo: Blob | null) => void;
  onPreparing: (preparing: boolean) => void;
  disabled: boolean;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const url = usePhotoUrl(photo);
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setError("");
    onPreparing(true);
    try {
      onPhoto(await prepareAssetPhoto(file));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t prepare the photo.");
    } finally {
      onPreparing(false);
    }
  }

  return (
    <fieldset className="rounded-xl border border-[#dbe2dd] p-3">
      <legend className="px-1 text-xs font-bold text-[#526059]">Asset photo (optional)</legend>
      {url && <img src={url} alt="Asset photo preview" className="mb-3 h-24 w-32 rounded-lg bg-[#edf2ee] object-contain" />}
      <div className="flex flex-wrap gap-2">
        <input ref={camera} type="file" aria-label="Camera photo" accept="image/*" capture="environment" hidden onChange={choose} disabled={disabled} />
        <input ref={upload} type="file" aria-label="Existing photo" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} disabled={disabled} />
        <Button type="button" variant="outline" disabled={disabled} onClick={() => camera.current?.click()}><Camera aria-hidden className="size-4" />Take photo</Button>
        <Button type="button" variant="outline" disabled={disabled} onClick={() => upload.current?.click()}><ImagePlus aria-hidden className="size-4" />Upload photo</Button>
        {photo && <Button type="button" variant="ghost" disabled={disabled} onClick={() => { setError(""); onPhoto(null); }}>Remove photo</Button>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-[#9b3f31]">{error}</p>}
    </fieldset>
  );
}

export function AssetPhotoButton({ record }: { record: ModuleRecord }) {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const url = usePhotoUrl(photo);
  if (record.page !== "Assets" || !record.workspaceCode || !record.attachment || !isAssetPhoto(record.attachment)) return null;
  const { workspaceCode, attachment } = record;

  return <>
    <button type="button" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
      onClick={() => {
        setOpen(true);
        if (photo) return;
        setError("");
        void loadAssetPhoto(attachment, workspaceCode, record.id).then(setPhoto, (failure) => {
          setError(failure instanceof Error ? failure.message : "Couldn’t load the photo.");
        });
      }}><Camera aria-hidden className="size-4" />View photo</button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader title="Asset photo" description={record.title} />
        {url ? <img src={url} alt={`Photo of ${record.title}`} className="max-h-[65dvh] w-full rounded-xl object-contain" />
          : error ? <p role="alert" className="text-sm text-[#9b3f31]">{error}</p> : <p role="status" className="text-sm text-[#65736b]">Loading photo…</p>}
      </DialogContent>
    </Dialog>
  </>;
}
