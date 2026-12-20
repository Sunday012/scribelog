import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { connectedWorkspaceEnabled } from "./connected-workspace";
import type { ModuleRecord, RecordStatus } from "./workflows";
import type { HierarchyLevel, WorkspaceIdentity, WorkspaceScope } from "./data";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = !connectedWorkspaceEnabled && Boolean(supabaseUrl && supabaseAnonKey);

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
    .select("role, workspaces!inner(code, name, level, fac_code, parent_code)")
    .eq("user_id", authData.user.id);
  if (error) return { workspaces: [], error: new Error(error.message) };
  const { data: tiers, error: tierError } = await supabase.rpc("my_workspace_tiers");
  if (tierError && !["PGRST202", "42883"].includes(tierError.code)) {
    return { workspaces: [], error: new Error(tierError.message) };
  }
  const tierByCode = new Map<string, { level_id: string | null; level_name: string; scope: WorkspaceScope }>(
    (Array.isArray(tiers) ? tiers : []).map((row) => [row.workspace_code, row]),
  );
  const workspaces = (data ?? []).flatMap((membership) => {
    type Unit = { code: string; name: string; level: string; fac_code: string; parent_code: string | null };
    const raw = membership.workspaces as unknown as Unit | Unit[] | null;
    const unit = Array.isArray(raw) ? raw[0] : raw;
    if (!unit) return [];
    const tier = tierByCode.get(unit.code);
    return [{ code: unit.code, name: unit.name, level: tier?.level_name ?? unit.level, hierarchyLevelId: tier?.level_id, scope: tier?.scope, authorizationCode: unit.fac_code, parentCode: unit.parent_code, role: membership.role, administrator: authData.user.user_metadata?.full_name ?? authData.user.email?.split("@")[0] ?? "Workspace member", email: authData.user.email ?? "" }];
  });
  return { workspaces, error: null };
}

export async function loadWorkspaceHierarchy(workspaceCode: string) {
  if (!supabase) return null;
  const shared = await supabase.rpc("workspace_structure", { p_workspace: workspaceCode });
  if (!shared.error) return (shared.data as HierarchyLevel[] | null) ?? null;
  if (!["PGRST202", "42883"].includes(shared.error.code)) throw new Error(shared.error.message);
  const { data, error } = await supabase.from("workspace_hierarchies").select("levels").eq("workspace_code", workspaceCode).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.levels as HierarchyLevel[] | undefined) ?? null;
}

export async function saveWorkspaceHierarchy(workspaceCode: string, levels: HierarchyLevel[]) {
  if (!supabase) return;
  const { error } = await supabase.from("workspace_hierarchies").upsert({ workspace_code: workspaceCode, levels });
  if (error) throw new Error(error.message);
}

export async function loadWorkspaceRecords(workspaceCode: string, module: string | string[]): Promise<ModuleRecord[]> {
  if (!supabase) return [];
  const query = supabase.from("records").select("*").eq("workspace_code", workspaceCode);
  const { data, error } = await (typeof module === "string"
    ? query.eq("module", module)
    : query.in("module", module).order("record_date", { ascending: false }).order("id"));
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id, workspaceCode, page: row.module, workflow: row.workflow,
    title: row.title, reference: row.reference, unit: row.church_unit,
    status: row.status, date: row.record_date, detail: row.details,
    fields: row.metadata, attachment: row.attachment_path ?? undefined, createdAt: row.created_at,
  }));
}

export async function loadRecentWorkspaceRecords(workspaceCode: string): Promise<Array<Pick<ModuleRecord, "id" | "page" | "title" | "createdAt">>> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("records")
    .select("id, module, title, created_at")
    .eq("workspace_code", workspaceCode)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: row.id, page: row.module, title: row.title, createdAt: row.created_at }));
}

export async function signOutFromSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function sendPasswordRecovery(email: string) {
  if (!supabase) return { configured: false as const, error: null };
  const redirectTo = typeof window === "undefined" ? undefined : `${window.location.origin}/returning`;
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
  if (error) throw new Error(error.message);
}

export async function syncRecordStatus(id: string, workspaceCode: string, status: RecordStatus) {
  if (!supabase) return;
  const { data, error } = await supabase.from("records").update({ status, updated_at: new Date().toISOString() })
    .eq("id", id).eq("workspace_code", workspaceCode).select("id").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Couldn’t update this record in the selected workspace.");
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
