import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ModuleRecord, RecordStatus } from "./workflows";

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
  if (!supabase) return { configured: false as const, error: null };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { configured: true as const, error };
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
