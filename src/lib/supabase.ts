import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ModuleRecord, RecordStatus } from "./workflows";
import type { WorkspaceIdentity, WorkspaceLevel } from "./data";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: typeof window !== "undefined",
        autoRefreshToken: typeof window !== "undefined",
        detectSessionInUrl: typeof window !== "undefined",
      },
    })
  : null;

export async function signInWithSupabase(email: string, password: string) {
  if (!supabase) return { configured: false as const, data: null, error: null };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { configured: true as const, data, error };
}

export async function getAuthenticatedWorkspaces(): Promise<{ workspaces: WorkspaceIdentity[]; error: Error | null }> {
  if (!supabase) return { workspaces: [], error: null };
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return { workspaces: [], error: new Error("Your sign-in session could not be verified.") };
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, permissions, workspaces!inner(code, name, level)")
    .eq("user_id", authData.user.id);
  if (error) return { workspaces: [], error: new Error(error.message) };
  const workspaces = (data ?? []).flatMap((membership) => {
    const raw = membership.workspaces as unknown as { code: string; name: string; level: WorkspaceLevel } | Array<{ code: string; name: string; level: WorkspaceLevel }>;
    const unit = Array.isArray(raw) ? raw[0] : raw;
    if (!unit) return [];
    return [{ ...unit, role: membership.role, administrator: authData.user.user_metadata?.full_name ?? authData.user.email?.split("@")[0] ?? "Workspace member", email: authData.user.email ?? "" }];
  });
  return { workspaces, error: null };
}

export async function signOutFromSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function sendPasswordRecovery(email: string) {
  if (!supabase) return { configured: false as const, error: null };
  const redirectTo = typeof window === "undefined" ? undefined : `${window.location.origin}/login`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  return { configured: true as const, error };
}

export async function syncModuleRecord(record: ModuleRecord, workspaceCode: string) {
  if (!supabase) return;
  const { error } = await supabase.from("records").upsert({
    id: record.id,
    workspace_code: workspaceCode,
    module: record.page,
    workflow: record.workflow,
    title: record.title,
    reference: record.reference,
    church_unit: record.unit,
    status: record.status,
    record_date: record.date,
    details: record.detail,
    metadata: record.fields ?? {},
    attachment_path: record.attachment ?? null,
    created_at: record.createdAt,
    updated_at: new Date().toISOString(),
  });
  if (error) console.warn("Scribe Log remote record sync failed", error.message);
}

export async function syncRecordStatus(id: string, status: RecordStatus) {
  if (!supabase) return;
  const { error } = await supabase.from("records").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) console.warn("Scribe Log remote status sync failed", error.message);
}

export async function uploadRecordAttachment(file: File, workspaceCode: string, recordId: string) {
  if (!supabase) return null;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${workspaceCode}/${recordId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from("church-records").upload(path, file, { upsert: false });
  if (error) {
    console.warn("Scribe Log attachment upload failed", error.message);
    return null;
  }
  await supabase.from("records").update({ attachment_path: path, updated_at: new Date().toISOString() }).eq("id", recordId);
  return path;
}
