import { connectedWorkspaceEnabled } from "./connected-workspace";
import { invitationApi } from "./invitation-api";
import { supabase } from "./supabase";

export interface ChurchProfile {
  contactEmail: string;
  phone: string;
  address: string;
  website: string;
  logoDataUrl: string | null;
}

export async function saveChurchProfile(workspaceCode: string, profile: ChurchProfile) {
  if (connectedWorkspaceEnabled) {
    await invitationApi<{ profile: ChurchProfile }>(`/api/workspaces/${encodeURIComponent(workspaceCode)}/profile`, { method: "POST", body: profile });
    return;
  }
  if (!supabase) throw new Error("The workspace service is unavailable.");
  const { error } = await supabase.from("church_profiles").upsert({
    workspace_code: workspaceCode,
    contact_email: profile.contactEmail,
    phone: profile.phone,
    address: profile.address,
    website: profile.website,
    logo_data_url: profile.logoDataUrl,
  });
  if (error) throw new Error(error.message);
}

export async function loadChurchProfile(workspaceCode: string): Promise<ChurchProfile | null> {
  if (connectedWorkspaceEnabled) {
    const result = await invitationApi<{ profile: ChurchProfile | null }>(`/api/workspaces/${encodeURIComponent(workspaceCode)}/profile`);
    return result.profile;
  }
  if (!supabase) return null;
  const { data, error } = await supabase.from("church_profiles")
    .select("contact_email, phone, address, website, logo_data_url")
    .eq("workspace_code", workspaceCode).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { contactEmail: data.contact_email, phone: data.phone, address: data.address, website: data.website, logoDataUrl: data.logo_data_url };
}

export async function prepareChurchLogo(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG, or WebP image under 5 MB.");
  }
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 320 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser couldn’t prepare the image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.8);
    if (result.length > 180000) throw new Error("This image is too detailed to save. Try a smaller picture.");
    return result;
  } finally {
    image.close();
  }
}
