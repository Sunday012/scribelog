import { supabase } from "./supabase";

const bucket = "church-records";
const localPrefix = "local-asset-photo:";
const isPhotoFile = /^asset-photo-[a-f0-9-]+\.webp$/;
const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function prepareAssetPhoto(file: File): Promise<Blob> {
  if (!allowed.has(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG, or WebP image up to 10 MB.");
  }
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Couldn’t open the picture. Try another one.");
  });
  try {
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn’t prepare the picture.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!result || result.type !== "image/webp") throw new Error("Couldn’t prepare the picture.");
    return result;
  } finally {
    image.close();
  }
}

function localPhoto(path: string, photo?: Blob): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("scribe-log-asset-photos", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("photos");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("photos", photo ? "readwrite" : "readonly");
      const store = tx.objectStore("photos");
      const request = photo ? store.put(photo, path) : store.get(path);
      tx.oncomplete = () => { db.close(); resolve(photo ? undefined : request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export function isAssetPhoto(path?: string) {
  return Boolean(path && isPhotoFile.test(path.split("/").at(-1) ?? ""));
}

export async function storeAssetPhoto(photo: Blob, workspaceCode: string, recordId: string, local: boolean) {
  const key = `${workspaceCode}/${recordId}/asset-photo-${crypto.randomUUID()}.webp`;
  if (local) {
    await localPhoto(key, photo);
    return `${localPrefix}${key}`;
  }
  if (!supabase) throw new Error("Photo storage is unavailable.");
  const { error } = await supabase.storage.from(bucket).upload(key, photo, { contentType: "image/webp", upsert: false });
  if (error) throw new Error("Couldn’t upload the photo. Try again, or remove it to save without a picture.");
  return key;
}

export async function loadAssetPhoto(path: string, workspaceCode: string, recordId: string) {
  const local = path.startsWith(localPrefix);
  const key = local ? path.slice(localPrefix.length) : path;
  if (!key.startsWith(`${workspaceCode}/${recordId}/`) || !isAssetPhoto(key)) {
    throw new Error("This photo is unavailable.");
  }
  if (local) {
    const photo = await localPhoto(key);
    if (photo) return photo;
    throw new Error("The photo was saved in a different browser or is no longer available.");
  }
  if (!supabase) throw new Error("Photo storage is unavailable.");
  const { data, error } = await supabase.storage.from(bucket).download(key);
  if (error || !data) throw new Error("Couldn’t load the photo.");
  return data;
}
