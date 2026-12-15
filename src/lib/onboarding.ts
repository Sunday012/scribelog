import { getAuthenticatedWorkspaces, supabase } from "./supabase";

const apiUrl = (import.meta.env.VITE_SCRIBELOG_API_URL as string | undefined)?.replace(/\/$/, "");

async function activationRequest(path: "verify" | "redeem", payload: object, token?: string) {
  if (!apiUrl || !supabase) throw new Error("Paid activation is unavailable until the account service is connected.");
  const response = await fetch(`${apiUrl}/activation/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Activation is temporarily unavailable.");
  return result;
}

export async function verifyPaidCode(code: string, email: string) {
  const result = await activationRequest("verify", { code, email });
  return result.valid === true;
}

export async function registerWorkspaceOwner(details: {
  email: string; password: string; displayName: string; responsibilities: string[];
}) {
  if (!supabase) throw new Error("The account service is unavailable.");
  const { data, error } = await supabase.auth.signUp({
    email: details.email,
    password: details.password,
    options: {
      emailRedirectTo: new URL("/login", window.location.origin).href,
      data: { full_name: details.displayName, responsibilities: details.responsibilities },
    },
  });
  if (error) throw new Error(error.message);
  return Boolean(data.session);
}

export async function activateChurch(code: string, name: string) {
  if (!supabase) throw new Error("The account service is unavailable.");
  const { data: { session: authSession } } = await supabase.auth.getSession();
  if (!authSession) throw new Error("Sign in and confirm your email first.");
  const { workspaceCode } = await activationRequest("redeem", { code, name }, authSession.access_token);
  const { data: { user } } = await supabase.auth.getUser();
  const memberships = await getAuthenticatedWorkspaces();
  const workspace = memberships.workspaces.find((item) => item.code === workspaceCode);
  if (!user || !workspace) throw new Error("Could not open your workspace. Please try again.");
  return {
    workspace,
    session: {
      userId: user.id,
      email: workspace.email,
      administrator: workspace.administrator,
      role: workspace.role,
      workspaces: memberships.workspaces,
    },
  };
}
